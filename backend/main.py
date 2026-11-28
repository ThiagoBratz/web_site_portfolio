import logging
import os
import time
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, Field

app = FastAPI(title="API Portfólio")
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

# configurações de proteção 
LIMITE_PEDIDOS = 5            # pedidos permitidos
JANELA_SEGUNDOS = 600         # a cada 10 minutos por IP
TAMANHO_MAXIMO_CORPO = 16 * 1024  # 16 KB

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


@app.get("/saude")
def saude():
    return {"status": "ok"}


@app.post("/contato")
def contato(dados: Contato):
    if dados.website:
        # robô: finge sucesso, mas descarta a mensagem
        logger.warning("Honeypot preenchido: mensagem descartada.")
        return {"ok": True, "mensagem": "Mensagem recebida."}

    return {"ok": True, "mensagem": "Mensagem recebida."}