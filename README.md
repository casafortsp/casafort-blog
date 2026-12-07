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
- **SEO da marca em todo post:** além da palavra-chave do tema, use a expressão "Casa Fort cooperativa habitacional" no `kw` (depois da vírgula), pelo menos 2 vezes no corpo (incluindo o parágrafo final) e "Casa Fort" na `desc` quando couber. Detalhes em `PAUTA.md`.
- Tom jornalístico e fácil de entender. Só fatos com fonte; nada de números inventados.
- Cada card tem a etiqueta "Tipo · Núcleo" (`kind` · `cat`), o botão "Ler notícia/Ler guia" e a data.

## Pauta (escolha do tema)

O tema de cada post novo vem de [`PAUTA.md`](PAUTA.md), aprovada pelo Luiz: procure a linha com a data de hoje e escreva aquele tema, com a categoria, o tipo e a palavra-chave indicados, seguindo as regras no topo da pauta. Quando houver linha para a data, ela vale no lugar do rodízio de categorias. Sem linha para a data, use o rodízio (Peruíbe, Zona Leste, Cooperativa). Diga no pull request qual linha da pauta foi usada.

Regras da própria Casa Fort (inscrição, capital social, contemplação, entrega, assembleias, saída) só podem vir de [`fontes/estatuto-casa-fort.md`](fontes/estatuto-casa-fort.md), a ficha de fatos do Estatuto Social e do Regimento Interno (versão 2026), citando o artigo. Isso vale para os posts "[Estatuto]" e também para os posts de marca.

## Ordem da home

Os 3 primeiros posts são do litoral/cooperativa (o primeiro vira o destaque); depois a lista alterna Zona Leste e litoral. Em cada grupo, o mais recente vem primeiro.

## Painel de revisão (`/painel/`)

Página para revisar, editar e publicar posts sem mexer no GitHub: **blog.casafortsp.com.br/painel/** (enquanto o domínio não estiver no ar, **casafortsp.github.io/casafort-blog/painel/**).

- **Fila de revisão:** cada pull request aberto que traz arquivos `posts/*.html` aparece como um post aguardando revisão.
- **Editor:** prévia com o visual real do blog (usa o mesmo `src/template.mjs` do gerador), texto editável direto na prévia, campos de título, resumo, Google (com contador de letras e simulação do resultado), data, núcleo, tipo, foto de capa (galeria ou envio de foto nova, convertida para WebP), perguntas frequentes e fontes. Vista de computador, celular e código HTML.
- **Checagem automática:** campos obrigatórios, tamanho do título e da descrição, menção a "Casa Fort" e "cooperativa habitacional", aviso de "comprar" (usar "adquirir"), fontes e foto.
- **Botões:** *Salvar* (commit na branch do PR), *Aprovar e publicar* (merge do PR; o Actions publica), *Pedir ajuste* (comentário no PR), *Descartar* (fecha o PR). Em posts já publicados, *Salvar e publicar* grava direto na `main` e *Excluir* apaga o arquivo do post na `main`.
- **Pauta:** o botão *Ver pauta de posts* mostra o `PAUTA.md` dentro do painel (com a próxima data destacada). Se a pauta ainda estiver num PR, aparece o botão *Aprovar pauta* (merge do PR).
- **Acesso:** duas formas.
  - **Nome e senha** (para a equipe, sem conta no GitHub): o painel fala com o servidor de login (`login-worker/`, um Cloudflare Worker grátis). A chave do GitHub fica guardada só nesse servidor, como segredo; o navegador nunca a vê. O servidor repassa ao GitHub só as ações do painel, só neste repositório, e anota em cada mudança quem fez ("Feito no painel por maria"). A sessão dura 30 dias. Só aparece quando o servidor está no ar.
  - **Chave de acesso do GitHub**: chave pessoal (fine-grained token) só do repositório `casafort-blog`, com escrita em *Contents* e *Pull requests*, colada no painel. Continua funcionando como antes.

### Ligar o login por senha (uma vez só)

1. **Criar a chave do servidor** (no GitHub, logado como `casafortsp`). Abra o painel, clique em *Entrar com chave de acesso do GitHub* → **Criar chave no GitHub**, e siga os mesmos passos de sempre (repositório `casafort-blog`; as permissões já vêm marcadas). Copie o código `github_pat_...`. Ela vale até 1 ano; quando vencer, gere outra e troque no passo 2.
2. **Criar o Worker** (na Cloudflare). *Workers & Pages* → **Create** → *Worker* (modelo "Hello World") → nome `casafort-painel-login` → **Deploy**.
   - **Edit code**: apague tudo, cole o conteúdo de `login-worker/worker.js` e clique em **Deploy**.
   - *Settings* → *Variables and Secrets* → **Add**, tipo **Secret**:
     - `GITHUB_TOKEN` = o código `github_pat_...` do passo 1.
     - `SENHAS` = as pessoas e senhas, assim: `luiz:SenhaDoLuiz;maria:SenhaDaMaria` (nome sem espaço; maiúsculas e acentos não importam; senha sem `;`).
     - Salve com **Deploy**.
   - *Settings* → *Domains & Routes* → **Add** → *Route*: zona `casafortsp.com.br`, rota `blog.casafortsp.com.br/painel/auth/*` → **Add route**. (O registro `blog` precisa continuar com a nuvem laranja.)
3. **Pronto.** Abra o painel: aparecem os campos **Nome** e **Senha**. Para conferir, `https://blog.casafortsp.com.br/painel/auth/config` deve mostrar `{"senha":true}`.

Se preferir deixar o Worker só no endereço `*.workers.dev`, pule a rota e troque `AUTH_URL` em `painel/painel.js` por esse endereço.

### Dar, trocar ou tirar acesso

Na Cloudflare, no Worker: *Settings* → *Variables and Secrets* → edite `SENHAS` → **Deploy**. Para dar acesso, acrescente `;nome:senha`. Para tirar, apague a pessoa. Qualquer mudança em `SENHAS` desconecta todo mundo, e cada um entra de novo com a senha atual.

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
