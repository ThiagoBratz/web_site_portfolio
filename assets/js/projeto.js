// Lê o ?id= da URL, procura o projeto no JSON e monta a página de detalhes.
const area = document.getElementById("projeto");

// Cria um elemento com texto (textContent é seguro contra HTML injetado)
function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}

// Só aceita links http/https
function urlSegura(url) {
  return typeof url === "string" && /^https?:\/\//.test(url);
}

// Rótulo pequeno em laranja, igual ao "03. TECNOLOGIAS" da página inicial
function rotulo(texto) {
  return criar("p", "eyebrow", texto);
}

// Seção com rótulo + título (o conteúdo é colocado depois)
function novaSecao(textoRotulo, titulo) {
  const sec = criar("section", "projeto-secao");
  sec.append(rotulo(textoRotulo), criar("h2", "", titulo));
  return sec;
}

// Ícone da tecnologia: usa o SVG se existir; se não, mostra as iniciais
function criarIcone(tec) {
  const caixa = criar("span", "tec-icone");
  if (tec.icone) {
    const img = criar("img");
    img.src = `assets/icons/tech/${tec.icone}.svg`;
    img.alt = "";
    img.width = 40;
    img.height = 40;
    caixa.append(img);
  } else {
    caixa.classList.add("tec-icone-texto");
    caixa.textContent = tec.nome.slice(0, 2);
  }
  return caixa;
}

// ---------- Ampliar imagem ao clicar ----------

// Um único <dialog> serve para todas as imagens da página
const visor = criar("dialog", "visor");
const visorImg = criar("img");
const visorFechar = criar("button", "visor-fechar", "×");
visorFechar.type = "button";
visorFechar.setAttribute("aria-label", "Fechar imagem");
visor.append(visorFechar, visorImg);
document.body.append(visor);

visorFechar.addEventListener("click", () => visor.close());
// clicar fora da imagem (no fundo escuro) também fecha
visor.addEventListener("click", (e) => {
  if (e.target === visor) visor.close();
});

// Imagem dentro de um botão: dá para clicar com o mouse ou abrir com Enter
function criarBotaoZoom(src, alt) {
  const botao = criar("button", "botao-zoom");
  botao.type = "button";
  botao.setAttribute("aria-label", `Ampliar imagem: ${alt}`);
  const img = criar("img");
  img.src = src;
  img.alt = alt;
  img.loading = "lazy";
  botao.append(img);
  botao.addEventListener("click", () => {
    visorImg.src = src;
    visorImg.alt = alt;
    visor.showModal();
  });
  return botao;
}

// ---------- Aparecer ao rolar ----------

// Observa os elementos e põe a classe "visivel" quando eles entram na tela
const observador = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("visivel");
        observador.unobserve(entrada.target); // anima só uma vez
      }
    });
  },
  { threshold: 0.2 }
);

// ---------- Blocos da página ----------

function montarTopo(projeto) {
  const topo = criar("div", "projeto-topo");
  topo.append(
    criar("h1", "", projeto.nome),
    criar("p", "projeto-meta", [projeto.categoria, projeto.status].filter(Boolean).join(" · ")),
    criar("p", "projeto-resumo", projeto.descricao)
  );

  const chips = criar("ul", "projeto-chips");
  (projeto.tecnologias || []).forEach((t) => chips.append(criar("li", "", t)));
  topo.append(chips);

  if (projeto.privado) {
    topo.append(criar("p", "projeto-aviso", "Repositório privado, a pedido da empresa."));
  }
  (projeto.links || [])
    .filter((l) => urlSegura(l.url))
    .forEach((l) => {
      const a = criar("a", "projeto-link", l.rotulo);
      a.href = l.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      topo.append(a);
    });
  return topo;
}

// Faixa de números ("3 ferramentas", "3 perfis"...)
function montarNumeros(numeros) {
  if (!numeros || !numeros.length) return null;
  const lista = criar("ul", "projeto-numeros");
  numeros.forEach((n) => {
    const li = criar("li");
    li.append(criar("strong", "", n.valor), criar("span", "", n.rotulo));
    lista.append(li);
  });
  return lista;
}

// Linha do tempo: Contexto → Desafio → Solução
function montarHistoria(d) {
  const etapas = [
    { numero: "01", titulo: "Contexto", pergunta: "De onde veio a ideia", texto: d.contexto },
    { numero: "02", titulo: "Desafio", pergunta: "O que era difícil", texto: d.desafio },
    { numero: "03", titulo: "Solução", pergunta: "O que eu construí", texto: d.solucao },
  ].filter((e) => e.texto);

  if (!etapas.length) return null;

  const sec = novaSecao("A história", "Do problema à solução");
  const linha = criar("ol", "projeto-linha");
  etapas.forEach((e) => {
    const li = criar("li", "projeto-etapa");
    li.append(
      criar("span", "etapa-numero", e.numero),
      criar("p", "etapa-pergunta", e.pergunta),
      criar("h3", "", e.titulo),
      criar("p", "", e.texto)
    );
    linha.append(li);
  });
  sec.append(linha);
  return sec;
}

// Funcionalidades: com imagem vira linha em zigue-zague; sem imagem vira card
function montarFuncionalidades(lista, titulo) {
  if (!lista || !lista.length) return null;
  const sec = novaSecao("Funcionalidades", titulo || "O que o sistema faz");

  const comImagem = lista.filter((f) => f.imagem);
  const semImagem = lista.filter((f) => !f.imagem);

  if (comImagem.length) {
    const vitrine = criar("ol", "projeto-vitrine");
    comImagem.forEach((f, i) => {
      const li = criar("li", "vitrine-linha");
      const fig = criar("figure", "vitrine-imagem");
      fig.append(criarBotaoZoom(f.imagem, f.alt || f.nome));
      const texto = criar("div", "vitrine-texto");
      texto.append(
        criar("span", "etapa-pergunta", String(i + 1).padStart(2, "0")),
        criar("h3", "", f.nome),
        criar("p", "", f.descricao)
      );
      li.append(fig, texto);
      vitrine.append(li);
    });
    sec.append(vitrine);
  }

  if (semImagem.length) {
    const grade = criar("ul", "projeto-funcoes");
    semImagem.forEach((f) => {
      const li = criar("li", "card-funcao");
      li.append(criar("h3", "", f.nome), criar("p", "", f.descricao));
      grade.append(li);
    });
    sec.append(grade);
  }
  return sec;
}

// Cards de tecnologias com ícone
function montarTecnologias(lista) {
  const tecs = (lista || []).filter((t) => t && t.nome);
  if (!tecs.length) return null;
  const sec = novaSecao("Por dentro", "Tecnologias e onde usei cada uma");
  const grade = criar("ul", "projeto-tecs");
  tecs.forEach((t) => {
    const li = criar("li", "card-tec");
    const texto = criar("div");
    texto.append(criar("h3", "", t.nome), criar("p", "", t.uso));
    li.append(criarIcone(t), texto);
    grade.append(li);
  });
  sec.append(grade);
  return sec;
}

// Galeria de imagens com legenda
function montarImagens(lista) {
  const imagens = (lista || []).filter((i) => i && i.src);
  if (!imagens.length) return null;
  const sec = novaSecao("Telas", "Como ficou");
  const grade = criar("div", "projeto-galeria");
  imagens.forEach((i) => {
    const fig = criar("figure", "projeto-figura");
    fig.append(criarBotaoZoom(i.src, i.alt || ""));
    if (i.legenda) fig.append(criar("figcaption", "", i.legenda));
    grade.append(fig);
  });
  sec.append(grade);
  return sec;
}

// ---------- Início ----------

async function iniciar() {
  if (!area) return; // esta página não é a de detalhes

  const id = new URLSearchParams(window.location.search).get("id");

  try {
    const resposta = await fetch("data/projetos.json");
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const projetos = await resposta.json();
    const projeto = projetos.find((p) => p.slug === id);

    if (!projeto) {
      area.replaceChildren(criar("p", "", "Projeto não encontrado."));
      return;
    }

    document.title = `${projeto.nome} | Thiago Bratz`;
    const d = projeto.detalhes || {};

    let capa = null;
    if (projeto.imagem) {
      capa = criar("img", "projeto-capa");
      capa.src = projeto.imagem;
      capa.alt = projeto.alt || projeto.nome;
    }

    const partes = [
      montarTopo(projeto),
      capa,
      montarNumeros(d.numeros),
      montarHistoria(d),
      montarFuncionalidades(d.funcionalidades, d.tituloFuncionalidades),
      montarTecnologias(d.tecnologias),
      montarImagens(d.imagens),
    ].filter(Boolean);

    // cada bloco entra com um pequeno atraso (efeito "cascata" no CSS)
    partes.forEach((p, i) => {
      p.classList.add("entrar");
      p.style.setProperty("--ordem", i);
    });

    area.replaceChildren(...partes);

    // linhas da vitrine e cards aparecem conforme a pessoa rola a página
    document
      .querySelectorAll(".vitrine-linha, .card-funcao, .card-tec")
      .forEach((el) => {
        el.classList.add("ao-rolar");
        observador.observe(el);
      });
  } catch (erro) {
    console.error("[projeto] Falha ao carregar:", erro);
    area.replaceChildren(criar("p", "", "Não foi possível carregar o projeto."));
  }
}

iniciar();