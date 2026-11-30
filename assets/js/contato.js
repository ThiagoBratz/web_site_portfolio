// Formulário de contato: envia a mensagem para o backend (FastAPI)

// no site publicado usa o backend no Render.
const RODANDO_LOCAL = ["127.0.0.1", "localhost"].includes(location.hostname);
const URL_BACKEND = RODANDO_LOCAL
  ? "http://127.0.0.1:8000"
  : "https://thiagobratz-api.onrender.com/";
const URL_API = `${URL_BACKEND}/contato`;

// o Render gratuito "dorme" e leva cerca de 1 minuto para acordar
const TEMPO_MAXIMO_MS = 70000; // desiste se o servidor não responder em 70 s
const CAMPOS = ["nome", "email", "assunto", "mensagem"];

const formContato = document.querySelector("#form-contato");
const statusForm = document.querySelector("#form-status");

if (formContato && statusForm) {
  // acorda o backend assim que a página abre; quando o visitante
  // terminar de escrever, o servidor já está pronto para o envio
  fetch(`${URL_BACKEND}/saude`).catch(() => {});
  const botaoEnviar = formContato.querySelector('button[type="submit"]');

  // mostra a mensagem geral (enviando, sucesso ou erro) na região aria-live
  function mostrarStatus(texto, tipo) {
    statusForm.textContent = texto;
    statusForm.className = `form-status ${tipo}`;
  }

  // apaga os erros de uma tentativa anterior
  function limparErros() {
    for (const campo of CAMPOS) {
      document.querySelector(`#erro-${campo}`).textContent = "";
      formContato
        .querySelectorAll(`[name="${campo}"]`)
        .forEach((elemento) => elemento.removeAttribute("aria-invalid"));
    }
    mostrarStatus("", "");
  }

  // recebe {"campo": "mensagem"} do backend e mostra cada erro no seu lugar
  function mostrarErros(erros) {
    let primeiroComErro = null;

    for (const [campo, texto] of Object.entries(erros)) {
      const paragrafo = document.querySelector(`#erro-${campo}`);
      if (!paragrafo) continue; // "_geral" não tem parágrafo próprio

      paragrafo.textContent = texto;
      const elementos = formContato.querySelectorAll(`[name="${campo}"]`);
      elementos.forEach((elemento) => elemento.setAttribute("aria-invalid", "true"));
      if (!primeiroComErro) primeiroComErro = elementos[0];
    }

    mostrarStatus(erros._geral || "Confira os campos destacados.", "erro");
    if (primeiroComErro) primeiroComErro.focus();
  }

  formContato.addEventListener("submit", async (evento) => {
    evento.preventDefault(); // não recarregar a página
    limparErros();

    const dadosForm = new FormData(formContato);
    const dados = {
      nome: dadosForm.get("nome"),
      email: dadosForm.get("email"),
      assunto: dadosForm.get("assunto"),
      mensagem: dadosForm.get("mensagem"),
    };

    const website = dadosForm.get("website"); // honeypot
    if (website) dados.website = website;

    botaoEnviar.disabled = true;
    formContato.setAttribute("aria-busy", "true");
    mostrarStatus("Enviando...", "enviando");

    try {
      const resposta = await fetch(URL_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
      });

      const corpo = await resposta.json().catch(() => ({}));

      if (resposta.ok) {
        formContato.reset();
        mostrarStatus("Mensagem enviada! Obrigado, respondo em breve.", "sucesso");
      } else if (corpo.erros) {
        mostrarErros(corpo.erros);
      } else {
        mostrarStatus("Não foi possível enviar agora. Tente novamente mais tarde.", "erro");
      }
    } catch {
      mostrarStatus(
        "Não consegui falar com o servidor. Verifique sua conexão e tente novamente.",
        "erro"
      );
    } finally {
      botaoEnviar.disabled = false;
      formContato.removeAttribute("aria-busy");
    }
  });
}