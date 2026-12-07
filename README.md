# Blog CASA FORT

Blog da CASA FORT Cooperativa Habitacional, publicado em **https://blog.casafortsp.com.br** pelo GitHub Pages.

Cada post vira uma página HTML própria (com título, descrição, Open Graph e dados estruturados JSON-LD), e o build também gera a home, `sitemap.xml`, `robots.txt`, `feed.xml` e `404.html`. Não há dependências: só Node 22.

## Como publicar um post novo

1. Crie `posts/<slug>.html`. O nome do arquivo é a URL: `posts/meu-post.html` vira `blog.casafortsp.com.br/meu-post/`. Use só letras minúsculas, números e hífen.
2. Faça commit na branch `main`. O GitHub Actions gera o site e publica em 1 a 2 minutos.

Formato do arquivo: um bloco JSON entre duas linhas `---`, e depois o corpo em HTML.

```html
---
{
 "title": "Título completo que aparece no post e nos cards",
 "seo": "Título para o Google (até 60 caracteres)",
 "desc": "Meta descrição para o Google (até 160 caracteres).",
 "kw": "palavra-chave principal",
 "ex": "Resumo curto que aparece nos cards da home.",
 "date": "2026-12-10",
 "cat": "Núcleo Peruíbe",
 "kind": "Notícia",
 "img": "hero-peruibe.webp",
 "pos": "center",
 "min": 4,
 "faq": [["Pergunta?", "Resposta."]],
 "src": [["Nome da fonte (dd/mm/aaaa)", "https://link-da-fonte"]]
}
---
<p class="lede">Primeiro parágrafo, em destaque.</p>
<h2>Intertítulo</h2>
<p>Texto...</p>
```

### Campos

| Campo | Obrigatório | O que é |
|---|---|---|
| `title` | sim | Título do post |
| `seo` | sim | `<title>` da página, até 60 caracteres |
| `desc` | sim | Meta descrição, até 160 caracteres |
| `ex` | sim | Resumo dos cards |
| `date` | sim | `AAAA-MM-DD`. Data futura = post agendado: só aparece a partir desse dia (o site é reconstruído todo dia às 6h de Brasília) |
| `cat` | sim | `Núcleo Peruíbe`, `Núcleo Leste SP` ou `Cooperativa` |
| `kind` | sim | `Notícia` ou `Guia` (muda o botão do card) |
| `kw` | não | Palavra-chave principal |
| `img` | não | Foto de `static/img/` para o topo e o card. Posts de `Núcleo Leste SP` usam card sem foto |
| `pos` | não | Enquadramento da foto (`center`, `60% center`...) |
| `min` | não | Minutos de leitura |
| `faq` | não | Perguntas frequentes (vira FAQPage no Google) |
| `src` | não | Fontes consultadas |
| `updated` | não | Data da última atualização (`AAAA-MM-DD`) |
| `draft` | não | `true` para não publicar |
| `rank` | não | Ordem fixa dos posts antigos; posts novos não precisam |

### Blocos de HTML disponíveis no corpo

- `<p class="lede">` parágrafo de abertura
- `<div class="lead-stamp"><strong>Título</strong><span>Texto</span></div>` caixa de destaque
- `<ul>`, `<h2>`, `<h3>`, `<strong>`, links internos como `<a href="/outro-slug/">`
- Imagem: `<figure><img src="/img/arquivo.webp" alt="descrição"><figcaption><span>Legenda</span><b>Crédito</b></figcaption></figure>`
- Tabela comparativa: `<div class="scroll"><table class="compare">...</table></div>`

## Regras de texto

- Use **"adquirir um imóvel" / "aquisição"**, nunca "comprar" / "compra" (compras da própria cooperativa, como terreno e materiais, podem ficar como "compra").
- Tom jornalístico e fácil de entender. Só fatos com fonte; nada de números inventados.
- Cada card tem a etiqueta "Tipo · Núcleo" (`kind` · `cat`), o botão "Ler notícia/Ler guia" e a data.

## Ordem da home

Os 3 primeiros posts são do litoral/cooperativa (o primeiro vira o destaque); depois a lista alterna Zona Leste e litoral. Em cada grupo, o mais recente vem primeiro.

## Painel de revisão (`/painel/`)

Página para revisar, editar e publicar posts sem mexer no GitHub: **blog.casafortsp.com.br/painel/** (enquanto o domínio não estiver no ar, **casafortsp.github.io/casafort-blog/painel/**).

- **Fila de revisão:** cada pull request aberto que traz arquivos `posts/*.html` aparece como um post aguardando revisão.
- **Editor:** prévia com o visual real do blog (usa o mesmo `src/template.mjs` do gerador), texto editável direto na prévia, campos de título, resumo, Google (com contador de letras e simulação do resultado), data, núcleo, tipo, foto de capa (galeria ou envio de foto nova, convertida para WebP), perguntas frequentes e fontes. Vista de computador, celular e código HTML.
- **Checagem automática:** campos obrigatórios, tamanho do título e da descrição, menção a "Casa Fort" e "cooperativa habitacional", aviso de "comprar" (usar "adquirir"), fontes e foto.
- **Botões:** *Salvar* (commit na branch do PR), *Aprovar e publicar* (merge do PR; o Actions publica), *Pedir ajuste* (comentário no PR), *Descartar* (fecha o PR). Em posts já publicados, *Salvar e publicar* grava direto na `main` e *Excluir* apaga o arquivo do post na `main`.
- **Pauta:** o botão *Ver pauta de posts* mostra o `PAUTA.md` dentro do painel (com a próxima data destacada). Se a pauta ainda estiver num PR, aparece o botão *Aprovar pauta* (merge do PR).
- **Acesso:** duas formas, e a chave fica guardada apenas no navegador de quem usa.
  - **Entrar com GitHub** (para a equipe, sem colar nada): login pelo GitHub App *Painel do blog CASA FORT*. Só aparece quando o servidor de login (`login-worker/`) está no ar. Entra quem é colaborador do repositório com permissão de escrita.
  - **Chave de acesso**: chave pessoal do GitHub (fine-grained token) só do repositório `casafort-blog`, com escrita em *Contents* e *Pull requests*. Continua funcionando como antes.

### Ligar o "Entrar com GitHub" (uma vez só)

O painel é estático. Para o login pelo GitHub existe um servidor bem pequeno, `login-worker/worker.js`, que roda grátis na Cloudflare (plano Workers Free) e só troca o código do GitHub pela chave de acesso. Ele não guarda nada.

1. **Criar o GitHub App** (no GitHub, logado como `casafortsp`). Abra [este link já preenchido](https://github.com/settings/apps/new?name=Painel%20do%20blog%20CASA%20FORT&description=Login%20do%20painel%20de%20revis%C3%A3o%20dos%20posts&url=https%3A%2F%2Fblog.casafortsp.com.br%2Fpainel%2F&callback_urls%5B%5D=https%3A%2F%2Fblog.casafortsp.com.br%2Fpainel%2F&public=false&webhook_active=false&contents=write&pull_requests=write), desça até o fim e clique em **Create GitHub App**.
   - Na página do app, copie o **Client ID**.
   - Clique em **Generate a new client secret** e copie o código (ele só aparece uma vez).
   - No menu da esquerda, **Install App** → **Install** → **Only select repositories** → marque `casafort-blog` → **Install**.
2. **Criar o Worker** (na Cloudflare). *Workers & Pages* → **Create** → *Worker* (modelo "Hello World") → nome `casafort-painel-login` → **Deploy**.
   - **Edit code**: apague tudo, cole o conteúdo de `login-worker/worker.js` e clique em **Deploy**.
   - *Settings* → *Variables and Secrets* → **Add**: `CLIENT_ID` (tipo *Text*, o Client ID) e `CLIENT_SECRET` (tipo *Secret*, o client secret). Salve com **Deploy**.
   - *Settings* → *Domains & Routes* → **Add** → *Route*: zona `casafortsp.com.br`, rota `blog.casafortsp.com.br/painel/auth/*` → **Add route**. (O registro `blog` precisa continuar com a nuvem laranja.)
3. **Pronto.** Abra o painel: aparece o botão **Entrar com GitHub**. Para conferir, `https://blog.casafortsp.com.br/painel/auth/config` deve mostrar o Client ID.

Se preferir deixar o Worker só no endereço `*.workers.dev`, pule a rota e troque `AUTH_URL` em `painel/painel.js` por esse endereço.

### Dar acesso a outra pessoa

1. A pessoa cria uma conta grátis no GitHub (se ainda não tiver) e passa o nome de usuário.
2. No repositório: *Settings* → *Collaborators* → **Add people** → nome de usuário → papel **Write**.
3. A pessoa aceita o convite que chega por e-mail, abre `blog.casafortsp.com.br/painel/` e clica em **Entrar com GitHub** → **Authorize**.

Para tirar o acesso, remova a pessoa em *Collaborators*. A sessão no painel dura 8 horas e se renova sozinha por até 6 meses enquanto a pessoa for colaboradora.

## Rodar no computador

```sh
node build.mjs        # gera _site/
npx serve _site       # opcional, para ver no navegador
```

## Estrutura

- `posts/` um arquivo por post
- `static/img/` fotos e ícones (copiados para `/img/`)
- `src/site.css` CSS do site principal (casafortsp.com.br), `src/blog.css` camada do blog, `src/blog.js` menu, filtro e formulário
- `build.mjs` gerador; `src/template.mjs` visual das páginas (usado também pela prévia do painel)
- `painel/` painel de revisão dos posts (publicado em `/painel/`, fora do Google)
- `login-worker/` servidor de login do painel (Cloudflare Worker; não vai para o site)
- `.github/workflows/deploy.yml` build e publicação no GitHub Pages
