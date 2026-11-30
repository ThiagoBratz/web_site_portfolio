import logging
import os
import time
from pathlib import Path
from typing import Literal

import httpx
from dotenv import load_dotenv

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, Field


logger = logging.getLogger("uvicorn.error")

# configurações do envio de e-mail (lidas do ambiente / arquivo .env)
load_dotenv(Path(__file__).parent / ".env")


def variavel_obrigatoria(nome: str) -> str:
    valor = os.getenv(nome, "").strip()
    if not valor:
        raise RuntimeError(
            f"Variável de ambiente {nome} não definida. "
            "Copie backend/.env.example para backend/.env e preencha."
        )
    return valor


RESEND_API_KEY = variavel_obrigatoria("RESEND_API_KEY")
EMAIL_REMETENTE = variavel_obrigatoria("EMAIL_REMETENTE")
EMAIL_DESTINO = variavel_obrigatoria("EMAIL_DESTINO")


# endereços (origens) do site que podem chamar esta API, separados por vírgula
ORIGENS_PERMITIDAS = [
    origem.strip()
    for origem in variavel_obrigatoria("ORIGENS_PERMITIDAS").split(",")
    if origem.strip()
]

# /docs, /redoc e /openapi.json só existem se MOSTRAR_DOCS=1 (no notebook)
MOSTRAR_DOCS = os.getenv("MOSTRAR_DOCS", "").strip() == "1"

app = FastAPI(
    title="API Portfólio",
    docs_url="/docs" if MOSTRAR_DOCS else None,
    redoc_url="/redoc" if MOSTRAR_DOCS else None,
    openapi_url="/openapi.json" if MOSTRAR_DOCS else None,
)

# configurações de proteção 
LIMITE_PEDIDOS = 5            # pedidos permitidos
JANELA_SEGUNDOS = 600         # a cada 10 minutos por IP
TAMANHO_MAXIMO_CORPO = 16 * 1024  # 16 KB

# envio pela API do Resend
URL_RESEND = "https://api.resend.com/emails"
TIMEOUT_ENVIO = 10  # segundos esperando o Resend antes de desistir

ROTULOS_ASSUNTO = {
    "estagio": "Estágio",
    "freelancer": "Freelancer",
    "projeto": "Projeto",
    "outro": "Outro",
}

MENSAGENS = {
    "nome": "Informe seu nome (de 2 a 100 caracteres).",
    "email": "Informe um e-mail válido.",
    "assunto": "Escolha um dos assuntos disponíveis.",
    "mensagem": "A mensagem deve ter de 10 a 2000 caracteres.",
}


class Contato(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Field(min_length=2, max_length=100)
    email: EmailStr
    assunto: Literal["estagio", "freelancer", "projeto", "outro"]
    mensagem: str = Field(min_length=10, max_length=2000)
    website: str = Field(default="", max_length=200)  # honeypot


# limite de requisições (rate limit)
historico: dict[str, list[float]] = {}


def ip_do_cliente(request: Request) -> str:
    """Devolve o IP real do visitante."""
    ip_cloudflare = request.headers.get("cf-connecting-ip", "").strip()
    if ip_cloudflare:
        return ip_cloudflare
    return request.client.host if request.client else "desconhecido"


def segundos_para_liberar(ip: str) -> int:
    """Devolve 0 se o pedido pode passar, ou quantos segundos faltam para liberar."""
    agora = time.monotonic()
    recentes = [t for t in historico.get(ip, []) if agora - t < JANELA_SEGUNDOS]

    if len(recentes) >= LIMITE_PEDIDOS:
        historico[ip] = recentes
        return int(JANELA_SEGUNDOS - (agora - recentes[0])) + 1

    recentes.append(agora)
    historico[ip] = recentes
    if len(historico) > 10_000:  # evita crescer sem parar
        historico.clear()
    return 0


def erro_json(status: int, texto: str, headers: dict | None = None) -> JSONResponse:
    return JSONResponse(
        status_code=status, content={"erros": {"_geral": texto}}, headers=headers
    )


@app.middleware("http")
async def protecoes(request: Request, call_next):
    if request.method == "POST" and request.url.path == "/contato":
        espera = segundos_para_liberar(ip_do_cliente(request))
        if espera:
            return erro_json(
                429,
                "Muitas tentativas. Tente novamente em alguns minutos.",
                {"Retry-After": str(espera)},
            )

        tamanho = request.headers.get("content-length")
        if tamanho is None or not tamanho.isdigit():
            return erro_json(411, "Tamanho do pedido não informado.")
        if int(tamanho) > TAMANHO_MAXIMO_CORPO:
            return erro_json(413, "Pedido grande demais.")

    return await call_next(request)


# CORS: adicionado DEPOIS do middleware de proteções para ficar por fora dele,
# assim até as respostas 411, 413 e 429 levam os cabeçalhos de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENS_PERMITIDAS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.exception_handler(RequestValidationError)
async def erro_de_validacao(request: Request, exc: RequestValidationError):
    erros = {}
    for erro in exc.errors():
        campo = str(erro["loc"][-1])
        if campo in MENSAGENS:
            erros[campo] = MENSAGENS[campo]
        else:
            erros["_geral"] = "Não foi possível ler os dados enviados."
    return JSONResponse(status_code=422, content={"erros": erros})


def linha_unica(texto: str) -> str:
    """Troca quebras de linha, tabs e espaços repetidos por um espaço só."""
    return " ".join(texto.split())


def enviar_email(dados: Contato) -> bool:
    """Envia a mensagem pelo Resend. Devolve True se deu certo, False se falhou."""
    nome = linha_unica(dados.nome)
    rotulo = ROTULOS_ASSUNTO[dados.assunto]

    corpo = (
        f"Nome: {nome}\n"
        f"E-mail: {dados.email}\n"
        f"Assunto: {rotulo}\n"
        "\n"
        "Mensagem:\n"
        f"{dados.mensagem}\n"
    )

    pedido = {
        "from": EMAIL_REMETENTE,
        "to": [EMAIL_DESTINO],
        "reply_to": dados.email,
        "subject": f"[Portfólio] {rotulo} - {nome}",
        "text": corpo,
    }

    try:
        resposta = httpx.post(
            URL_RESEND,
            json=pedido,
            headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
            timeout=TIMEOUT_ENVIO,
        )
    except httpx.HTTPError as erro:
        logger.error("Falha de conexão com o Resend: %r", erro)
        return False

    if resposta.status_code >= 400:
        logger.error(
            "Resend recusou o envio (status %s): %s",
            resposta.status_code,
            resposta.text,
        )
        return False

    return True


@app.get("/saude")
def saude():
    return {"status": "ok"}


@app.post("/contato")
def contato(dados: Contato):
    if dados.website:
        # robô: finge sucesso, mas descarta a mensagem
        logger.warning("Honeypot preenchido: mensagem descartada.")
        return {"ok": True, "mensagem": "Mensagem recebida."}

    if not enviar_email(dados):
        return erro_json(
            500, "Não foi possível enviar sua mensagem agora. Tente novamente mais tarde."
        )

    return {"ok": True, "mensagem": "Mensagem recebida."}