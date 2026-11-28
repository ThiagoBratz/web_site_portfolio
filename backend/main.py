from typing import Literal

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, Field

app = FastAPI(title="API Portfólio")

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
    return {"ok": True, "mensagem": "Mensagem recebida."}