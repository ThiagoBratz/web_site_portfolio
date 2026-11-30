// Só aceita links que começam com http:// ou https://
function linkSeguro(url) {
  return typeof url === "string" && /^https?:\/\//.test(url);
}

// Cria um elemento; o texto entra por textContent (seguro, nunca innerHTML)
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Ícone de documento (SVG criado por código, sem innerHTML)
function criarIconeDocumento() {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icone-linha");
  svg.setAttribute("aria-hidden", "true");

  [
    "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z",
    "M14 3v5h5",
    "M9 13h6M9 17h6",
  ].forEach((d) => {
    const caminho = document.createElementNS(NS, "path");
    caminho.setAttribute("d", d);
    svg.append(caminho);
  });

  return svg;
}

// Ícone do GitHub (preenchido, mesmo desenho do #i-github da index.html)
function criarIconeGithub() {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "icone");
  svg.setAttribute("aria-hidden", "true");

  const caminho = document.createElementNS(NS, "path");
  caminho.setAttribute(
    "d",
    "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
  );
  svg.append(caminho);

  return svg;
}

// É um link do GitHub? (vira ícone em cima da imagem, não texto)
function ehGithub(url) {
  return /^https:\/\/github\.com\//.test(url);
}

// comFade = true na index.html (o card aparece com fade ao rolar);
// em projetos.html não existe esse efeito, então passamos false.
function criarCardProjeto(p, comFade = true) {
  const card = criarElemento("article", comFade ? "card-projeto revelar" : "card-projeto");

  let imagem;
  if (p.imagem) {
    imagem = criarElemento("img", "projeto-imagem");
    imagem.src = p.imagem;
    imagem.alt = p.alt;
    imagem.width = 1200;
    imagem.height = 675;
    imagem.loading = "lazy";
    imagem.decoding = "async";
  } else {
    imagem = criarElemento("div", "projeto-imagem projeto-sem-imagem", "Imagem em breve");
  }

  // wrapper da imagem: é nele que o hover acontece
  const midia = criarElemento("div", "projeto-midia");
  midia.append(imagem);

  // links (só http/https); os do GitHub viram botão-ícone, os outros ficam como texto
  const links = (p.links || []).filter((l) => linkSeguro(l.url));
  const linkGithub = links.find((l) => ehGithub(l.url));
  const outrosLinks = links.filter((l) => l !== linkGithub);

  // botões redondos que aparecem no hover da imagem (lado a lado)
  const acoes = criarElemento("div", "projeto-acoes");

  // botão de documento: só existe se o projeto tiver "slug" no JSON
  if (p.slug) {
    const detalhes = criarElemento("a", "projeto-detalhes");
    detalhes.href = `projeto.html?id=${encodeURIComponent(p.slug)}`;
    detalhes.setAttribute("aria-label", `Ver detalhes do projeto ${p.nome}`);
    detalhes.title = "Ver detalhes";
    detalhes.append(criarIconeDocumento());
    acoes.append(detalhes);
  }

  // botão do GitHub: só existe se o projeto tiver um link do GitHub
  if (linkGithub) {
    const github = criarElemento("a", "projeto-detalhes");
    github.href = linkGithub.url;
    github.target = "_blank";
    github.rel = "noopener noreferrer";
    github.setAttribute("aria-label", `Ver o código do ${p.nome} no GitHub (abre em nova aba)`);
    github.title = "Ver no GitHub";
    github.append(criarIconeGithub());
    acoes.append(github);
  }

  if (acoes.children.length > 0) midia.append(acoes);

  const corpo = criarElemento("div", "projeto-corpo");
  corpo.append(criarElemento("h3", "", p.nome));
  corpo.append(criarElemento("p", "meta", `${p.categoria} · ${p.status}`));
  // o aviso de repositório privado aparece só na página de detalhes (projeto.js)
  corpo.append(criarElemento("p", "", p.descricao));

  const etiquetas = criarElemento("ul", "etiquetas");
  etiquetas.setAttribute("aria-label", `Tecnologias do ${p.nome}`);
  (p.tecnologias || []).forEach((t) => etiquetas.append(criarElemento("li", "", t)));
  corpo.append(etiquetas);

  // demais links (que não são do GitHub) continuam como texto embaixo
  if (outrosLinks.length > 0) {
    const lista = criarElemento("ul", "projeto-links");
    outrosLinks.forEach((l) => {
      const item = criarElemento("li");
      const a = criarElemento("a", "", l.rotulo);
      a.href = l.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", `${l.rotulo} (abre em nova aba)`);
      item.append(a);
      lista.append(item);
    });
    corpo.append(lista);
  }

  card.append(midia, corpo);
  return card;
}

function textoResumoProjetos(projetos) {
  const total = projetos.length;
  const emDesenvolvimento = projetos.filter((p) => p.status.toLowerCase().includes("desenvolvimento")).length;
  const palavra = total === 1 ? "projeto" : "projetos";
  if (emDesenvolvimento === 0) return `${total} ${palavra} · todos concluídos`;
  return `${total} ${palavra} · ${emDesenvolvimento} em desenvolvimento`;
}

/* ---------- Galeria de projetos (projetos.html) ---------- */

async function iniciarPaginaProjetos() {
  const grade = document.querySelector("#todos-projetos");
  if (!grade) return; // esta página não é a galeria

  const resumo = document.querySelector("#projetos-resumo");

  try {
    const resposta = await fetch("data/projetos.json");
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

    const projetos = await resposta.json();
    grade.replaceChildren(...projetos.map((p) => criarCardProjeto(p, false)));
    resumo.textContent = textoResumoProjetos(projetos);
  } catch (erro) {
    console.error("[projetos] Falha ao carregar o JSON:", erro);
    resumo.textContent = "Não foi possível carregar os projetos agora.";
  }
}

iniciarPaginaProjetos();