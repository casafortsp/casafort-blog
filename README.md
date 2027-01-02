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
 "src": [["Nome da fonte (dd/mm/aaaa)", "https://link-da-fonte"]],
 "imagens": [
  {"onde": "capa", "estilo": "foto", "cena": "O que a foto de capa mostra, com detalhes."},
  {"onde": "corpo", "depois": "Intertítulo", "estilo": "ilustração", "cena": "O que a imagem mostra.", "alt": "Descrição curta da imagem", "legenda": "Legenda que aparece embaixo"}
 ]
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
| `editoria` | sim, em post novo do agente | Editoria do tema (lista em `AGENTE.md`), usada para variar os assuntos |
| `imagens` | sim, em post novo | Imagens sugeridas para fazer no ChatGPT (veja abaixo) |
| `rank` | não | Ordem fixa dos posts antigos; posts novos não precisam |

### Blocos de HTML disponíveis no corpo

- `<p class="lede">` parágrafo de abertura
- `<div class="lead-stamp"><strong>Título</strong><span>Texto</span></div>` caixa de destaque
- `<ul>`, `<h2>`, `<h3>`, `<strong>`, links internos como `<a href="/outro-slug/">`
- Imagem: `<figure><img src="/img/arquivo.webp" alt="descrição"><figcaption><span>Legenda</span><b>Crédito</b></figcaption></figure>`
- Tabela comparativa: `<div class="scroll"><table class="compare">...</table></div>`
- Infográfico ou mapa: `<figure class="info"><img src="/img/info/arquivo.svg" alt="descrição" width="800" height="600" loading="lazy"><figcaption><span>Legenda</span><b>Arte: CASA FORT</b></figcaption></figure>`

### Imagens no corpo do post (obrigatório)

Todo post novo precisa ter **pelo menos 1 imagem no meio do texto**, além da foto de capa (`img`). Posts com mais de 4 minutos de leitura devem ter 2. A imagem precisa **complementar a informação**, não só enfeitar:

- **Infográfico** que resume o post: etapas (como funciona), comparação lado a lado, números principais, checklist, linha do tempo.
- **Mapa ou diagrama esquemático**: estações de uma linha de metrô/trem, trajeto de uma obra, onde fica um lugar. Escreva "esquemático" ou "fora de escala" na imagem e na legenda, e só use nomes e números que estão no texto e nas fontes do post.
- **Foto do empreendimento** de `static/img/` (apartamentos, plantas, lazer, portaria), quando o assunto for o Condomínio CASA FORT Peruíbe I ou a cooperativa. Não repita a foto da capa.

Como fazer:

1. Infográficos e mapas são SVG em `static/img/info/`, gerados por `tools/ilustracoes.py` (visual do site: azul `#123765`, laranja `#ff9a16`, fundo creme `#f5f1e8`, Arial, 800 px de largura, letras com 18 px ou mais, rodapé "CASA FORT Cooperativa Habitacional" e a fonte dos dados). Para um post novo, copie a função mais parecida, troque textos e números, chame-a no fim do arquivo e rode `python3 tools/ilustracoes.py`. Confira o resultado no navegador, inclusive na largura de celular.
2. Insira com o bloco `<figure class="info">` acima, com `width` e `height` iguais ao `viewBox` do SVG e `loading="lazy"`.
3. **Texto alternativo (`alt`)** descreve o que a imagem mostra, em uma frase, com a palavra-chave do post quando couber naturalmente (ex.: "Infográfico: como funciona a cooperativa habitacional..."). Não repita só o título.
4. **Legenda** (`<span>`) diz o que é; **crédito** (`<b>`) é "Arte: CASA FORT" para os nossos infográficos, "Condomínio CASA FORT Peruíbe I" para as fotos do empreendimento, ou o autor e a licença para imagem de terceiros.
5. Imagem de terceiros só com licença livre (Creative Commons ou domínio público, por exemplo do Wikimedia Commons), com autor e licença no crédito, convertida para WebP com até 1600 px de largura. Nunca use logotipo, mapa oficial ou arte de outra marca (Metrô, CPTM, Prefeitura etc.); desenhe a versão esquemática.

O painel (`/painel/`) avisa quando o post não tem imagem no corpo ou tem imagem sem `alt`.

## Imagens feitas no ChatGPT

Todo post novo traz no campo `imagens` a descrição de cada imagem que ele precisa: **uma capa** (`"onde": "capa"`) e as **imagens do corpo** (`"onde": "corpo"`), pelo menos 1, ou 2 se a leitura passar de 4 minutos. Posts sobre o próprio condomínio podem ficar sem capa sugerida, porque já têm fotos reais (`"imagens": []` quando não há nada a fazer).

| Chave | O que é |
|---|---|
| `onde` | `capa` ou `corpo` |
| `cena` | O que a imagem mostra, em português, com detalhes: pessoas, lugar, hora do dia, clima. Cena genérica e ilustrativa, nunca a "foto" de um lugar real específico |
| `estilo` | `foto` (foto realista) ou `ilustração` (mapas esquemáticos, etapas, comparações) |
| `depois` | Só no corpo: texto exato do intertítulo (`<h2>`) depois do qual a imagem entra |
| `alt` | Só no corpo: descrição curta da imagem, para o Google e leitores de tela |
| `legenda` | Só no corpo: legenda embaixo da imagem |
| `arquivo` | Preenchido pelo painel quando a imagem é enviada (não escreva à mão) |

No painel, o quadro **Imagens com o ChatGPT** junta a cena com as regras fixas (em `promptImagem`, no `src/template.mjs`): formato (capa 16:9 com área calma no canto inferior esquerdo para o título; corpo 3:2 para cerca de 800 px de largura), as cores do site (azul-marinho #123765, laranja #ff9a16, creme #f5f1e8) e o que evitar (texto e letras na imagem, logotipos inventados ou de empresas, lugar real retratado como se fosse foto, pessoas deformadas, marcas d'água). Os botões:

- **Copiar prompt**: copia o pedido completo para colar no ChatGPT.
- **Abrir no ChatGPT**: abre o ChatGPT com o pedido já escrito (e também copiado, caso ele não apareça).
- **Enviar imagem**: escolha o arquivo que o ChatGPT gerou. O painel converte para WebP (capa com até 1600 px, corpo com 800 px de largura), grava em `static/img/ia-<slug>-capa.webp` ou `ia-<slug>-<n>.webp`, troca a capa ou põe a figura no texto, logo depois do primeiro parágrafo do intertítulo escolhido, com o crédito "Imagem ilustrativa". Depois é só **Salvar**.

Dá para mudar a cena, o estilo e a legenda no próprio quadro, ou sugerir outra imagem. Posts sem o campo `imagens` ganham no painel uma sugestão de capa feita a partir do título.

## Agente de posts automáticos

A tarefa agendada que escreve posts (seg/qua/sex, 7h13) segue o **`AGENTE.md`**: tema de cada dia, editorias de notícias, checagem de fatos, SEO, imagens e quando o post entra como rascunho. Para mudar o agente, edite esse arquivo.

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
- **Imagens com o ChatGPT:** prompt pronto para cada imagem do post, botão de copiar e envio da imagem gerada (veja "Imagens feitas no ChatGPT").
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

**Como está hoje (07/12/2026):** o Worker roda numa conta Cloudflare própria do blog, sem rota no domínio, no endereço `https://casafort-painel-login.fortleste-oficial.workers.dev` (é o `AUTH_URL` em `painel/painel.js`). A chave `GITHUB_TOKEN` se chama "Servidor de login do painel CASA FORT" no GitHub e vence em 07/12/2027: antes disso, gere outra e troque o segredo no Worker.

### Dar, trocar ou tirar acesso

Na Cloudflare, no Worker: *Settings* → *Variables and Secrets* → edite `SENHAS` → **Deploy**. Para dar acesso, acrescente `;nome:senha`. Para tirar, apague a pessoa. Qualquer mudança em `SENHAS` desconecta todo mundo, e cada um entra de novo com a senha atual.

## Rodar no computador

```sh
node build.mjs        # gera _site/
npx serve _site       # opcional, para ver no navegador
```

## Estrutura

- `posts/` um arquivo por post
- `static/img/` fotos e ícones (copiados para `/img/`); `static/img/info/` infográficos e mapas em SVG
- `tools/ilustracoes.py` gera os SVGs de `static/img/info/`
- `src/site.css` CSS do site principal (casafortsp.com.br), `src/blog.css` camada do blog, `src/blog.js` menu, filtro e formulário
- `build.mjs` gerador; `src/template.mjs` visual das páginas (usado também pela prévia do painel)
- `painel/` painel de revisão dos posts (publicado em `/painel/`, fora do Google)
- `login-worker/` servidor de login do painel (Cloudflare Worker; não vai para o site)
- `.github/workflows/deploy.yml` build e publicação no GitHub Pages
