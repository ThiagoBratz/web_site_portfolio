# Portfólio — Thiago Bratz

![Prévia do portfólio](assets/img/og-image.jpg)

Portfólio pessoal de Thiago Bratz, desenvolvedor em formação com foco em Python e Backend.

🔗 **Site no ar:** [thiagobratz.vercel.app](https://thiagobratz.vercel.app)

## Sobre o projeto

Site moderno, responsivo e profissional, pensado para recrutadores e empresas. Ele apresenta minha trajetória, as tecnologias que uso e estudo, meus projetos e certificados, e tem um formulário de contato com envio real de e-mail. Cada parte do site é um conhecimento colocado em prática: o projeto inteiro foi construído passo a passo, do conteúdo à publicação, como parte do meu estudo de desenvolvimento web.

## Status

✅ Publicado e funcionando. Falta só a etapa final de revisão e divulgação.

- [x] Etapa 0: conteúdo
- [x] Etapa 1: planejamento
- [x] Etapa 2: ambiente e Git
- [x] Etapa 3: estrutura HTML e publicação do esqueleto
- [x] Etapa 4: identidade visual (CSS, mobile-first)
- [x] Etapa 5: interações simples (menu, transições, animações, cards a partir de `data/`)
- [x] Etapa 6: carrossel de certificados e páginas de galeria
- [x] Etapa 7: backend e formulário de contato (FastAPI, e-mail real)
- [x] Etapa 8: revisão responsiva, acessibilidade e desempenho
- [ ] Etapa 9: finalização e publicação

## O que o site tem

- **Página única com seis seções:** Início, Sobre mim, Tecnologias, Projetos, Certificados e Contato.
- **Transição entre seções em tela cheia** no desktop (a seção atual sobe e a próxima entra de baixo com fade), controlada por JavaScript. Quando a janela é pequena, o JavaScript falha ou o sistema pede movimento reduzido, o site usa a rolagem normal. No celular, a rolagem é sempre a nativa.
- **Carrossel de certificados** com o certificado central em destaque e os vizinhos nas laterais, controlado por setas, teclado (← →), toque e clique.
- **Páginas de galeria** com todos os projetos (`projetos.html`) e todos os certificados (`certificados.html`).
- **Página de detalhes de cada projeto** (`projeto.html?id=<slug>`), com contexto, desafio, solução, números, funcionalidades com prints e as tecnologias usadas.
- **Formulário de contato com envio real de e-mail:** o site envia a mensagem para uma API em FastAPI, que valida os dados e envia o e-mail pelo Resend.
- **Conteúdo separado do código:** projetos e certificados vivem em arquivos JSON, e os cards e as páginas são montados por JavaScript.

### Segurança do formulário

O backend não confia no navegador: tudo o que chega é validado de novo no servidor.

- Validação dos campos com Pydantic (tamanhos, e-mail válido, assunto entre as opções permitidas).
- Campo invisível (*honeypot*) para barrar robôs de spam.
- Limite de 5 envios a cada 10 minutos por IP (*rate limit*) e limite de 16 KB por pedido.
- CORS liberado só para o endereço do site.
- Credenciais em variáveis de ambiente, nunca no GitHub.
- Documentação automática da API (`/docs`) desligada em produção.

### Desempenho e acessibilidade

- **Lighthouse aprovado** no celular e no desktop.
- Imagens em WebP, redimensionadas para o tamanho exibido (cerca de 2,4 MB viraram cerca de 170 KB).
- Fontes em `.woff2`, hospedadas no próprio projeto e pré-carregadas, sem "pulo" do layout quando carregam.
- Animações usando só `transform` e `opacity`, que não obrigam o navegador a redesenhar a página.
- **axe sem nenhum aviso** em todas as páginas, no desktop e no celular.
- Link "Pular para o conteúdo", foco visível, navegação completa pelo teclado, `aria-current` no menu, anúncio de posição do carrossel com `aria-live`, hierarquia de títulos correta e respeito a `prefers-reduced-motion`.
- SEO básico: descrição, favicon e prévia do link (Open Graph) para LinkedIn e WhatsApp.

## Tecnologias

**Site (frontend)**
- HTML5, CSS3 e JavaScript puros (sem frameworks)
- Fontes Inter e JetBrains Mono, hospedadas no próprio projeto

**API do formulário (backend)**
- Python e FastAPI
- Pydantic (validação) e Uvicorn (servidor)
- Resend (envio de e-mail)

**Publicação e ferramentas**
- Vercel (site) e Render (API)
- Git e GitHub para versionamento

## Arquitetura

```text
Visitante ──► Site estático (Vercel)
                 │  HTML, CSS, JS e os JSON de data/
                 │
                 │  POST /contato (só o formulário)
                 ▼
              API FastAPI (Render) ──► Resend ──► meu e-mail
```

- **Site na Vercel:** é publicado automaticamente a cada push na branch `main`.
- **API no Render:** só existe para o formulário de contato. É publicada de novo quando um push altera a pasta `backend/`.
- O plano gratuito do Render "dorme" após 15 minutos sem uso e leva cerca de 1 minuto para acordar. Para disfarçar essa espera, o site chama `GET /saude` assim que a página abre, acordando a API antes de o visitante chegar ao formulário.

## Estrutura de pastas

```text
portfolio/
├── index.html            # página principal (seções em tela cheia)
├── projetos.html         # galeria com todos os projetos
├── projeto.html          # detalhes de um projeto (?id=<slug>)
├── certificados.html     # galeria com todos os certificados
├── assets/               # o que o visitante vê ou baixa
│   ├── css/
│   │   ├── style.css         # estilos gerais
│   │   └── certificados.css  # carrossel e galerias
│   ├── js/
│   │   ├── main.js           # menu, progresso, fade e modo tela cheia
│   │   ├── projetos.js       # cards de projeto (home e galeria)
│   │   ├── projeto.js        # página de detalhes do projeto
│   │   ├── certificados.js   # carrossel e galeria de certificados
│   │   └── contato.js        # formulário de contato (envio para a API)
│   ├── img/
│   ├── icons/
│   ├── fonts/
│   └── docs/             # currículo em PDF
├── data/                 # conteúdo que eu atualizo
│   ├── projetos.json
│   └── certificados.json
├── backend/              # API do formulário de contato
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example      # modelo das variáveis de ambiente (sem valores reais)
├── .gitignore
└── README.md
```

## Como rodar localmente

### 1. Site

O site é estático, mas lê os arquivos de `data/` com `fetch`, o que **não funciona abrindo o `index.html` direto no navegador** (`file://`). É preciso um servidor local. Duas opções:

- **Extensão Live Server do VS Code:** clique com o botão direito no `index.html` e escolha "Open with Live Server".
- **Python:**

  ```bash
  python3 -m http.server 5500
  ```

  Depois abra `http://127.0.0.1:5500` no navegador.

### 2. API do formulário (opcional, só para testar o envio)

Rodando em `127.0.0.1` ou `localhost`, o site envia o formulário para `http://127.0.0.1:8000` em vez da API publicada. Em outro terminal:

```bash
cd backend
python3 -m venv .venv            # cria o ambiente virtual (só na primeira vez)
source .venv/bin/activate        # ativa o ambiente virtual
pip install -r requirements.txt  # instala as dependências (só na primeira vez)
cp .env.example .env             # cria o .env (só na primeira vez) e preencha os valores
uvicorn main:app --reload
```

No `.env` local, use `ORIGENS_PERMITIDAS=http://127.0.0.1:5500,http://localhost:5500` e `MOSTRAR_DOCS=1` para ver a documentação em `http://127.0.0.1:8000/docs`.

## Variáveis de ambiente

Credenciais **nunca** vão para o GitHub. O backend lê as configurações de um arquivo `backend/.env`, que está no `.gitignore`. O `backend/.env.example` documenta o que é necessário, sem valores reais:

| Variável | Para que serve |
|---|---|
| `RESEND_API_KEY` | Chave da API do Resend, que envia o e-mail |
| `EMAIL_REMETENTE` | Remetente que aparece no e-mail recebido |
| `EMAIL_DESTINO` | E-mail que recebe as mensagens do formulário |
| `ORIGENS_PERMITIDAS` | Endereços do site que podem chamar a API, separados por vírgula |
| `MOSTRAR_DOCS` | `1` mostra `/docs`, `/redoc` e `/openapi.json` (só no computador local) |

Em produção, essas variáveis ficam no painel do Render, e a `MOSTRAR_DOCS` não é criada.

## Como atualizar o conteúdo

Não é preciso mexer no HTML: basta editar os arquivos em `data/`.

### Novo projeto (`data/projetos.json`)

```json
{
  "slug": "nome-do-projeto",
  "nome": "Nome do projeto",
  "categoria": "Sistema web",
  "status": "Em desenvolvimento",
  "descricao": "Uma frase sobre o projeto.",
  "imagem": "assets/img/projetos/arquivo.webp",
  "alt": "Descrição da imagem",
  "tecnologias": ["Python", "FastAPI"],
  "privado": false,
  "links": [{ "rotulo": "Repositório", "url": "https://github.com/..." }],
  "destaque": false,
  "detalhes": { }
}
```

- `slug` é o identificador usado no endereço da página de detalhes (`projeto.html?id=nome-do-projeto`).
- Com `"imagem": ""`, o card mostra "Imagem em breve".
- O objeto `detalhes` preenche a página do projeto (`numeros`, `contexto`, `desafio`, `solucao`, `funcionalidades`, `tecnologias` e `imagens`). Os projetos que já estão no arquivo servem de exemplo completo.
- A página principal mostra só os projetos com `"destaque": true`. A página `projetos.html` mostra todos.

### Novo certificado (`data/certificados.json`)

```json
{
  "titulo": "Título do curso",
  "instituicao": "Alura",
  "horas": 8,
  "data": "2026-09-20",
  "imagem": "assets/img/certificados/arquivo.webp",
  "alt": "Descrição da imagem",
  "link": "https://link-de-validacao",
  "destaque": true
}
```

O carrossel mostra só os certificados com `"destaque": true`. A página `certificados.html` mostra todos, do mais recente para o mais antigo.

### Imagens

Converta as imagens para WebP antes de adicionar, para o site continuar leve:

```bash
cwebp -q 80 imagem.png -o imagem.webp
```

## Inspirações

O visual parte dos meus próprios mockups, com referências de transições e tecnologias em [marcomachado.dev.br](https://marcomachado.dev.br) e de certificados e contato em [ryanjeimysson.vercel.app](https://ryanjeimysson.vercel.app).

## Contato

- Site: [thiagobratz.vercel.app](https://thiagobratz.vercel.app)
- GitHub: [ThiagoBratz](https://github.com/ThiagoBratz)
- LinkedIn: [Thiago Bratz](https://www.linkedin.com/in/thiago-bratz-31353a413)