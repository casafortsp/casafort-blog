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
- **Acesso:** chave pessoal do GitHub (fine-grained token) só do repositório `casafort-blog`, com permissão de escrita em *Contents* e *Pull requests*. A chave fica guardada apenas no navegador de quem usa; sem ela o painel não faz nada. Não há servidor nem custo.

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
- `.github/workflows/deploy.yml` build e publicação no GitHub Pages
