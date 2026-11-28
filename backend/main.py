from fastapi import FastAPI

app = FastAPI(title="API do Portfólio")


@app.get("/saude")
def saude():
    return {"status": "ok"}