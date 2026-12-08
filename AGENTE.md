# Agente de posts automáticos

Regras para a tarefa agendada que escreve um post novo toda segunda, quarta e sexta às 7h13 (horário de Brasília). Este arquivo vale mais do que o roteiro da tarefa quando os dois forem diferentes. Para mudar o comportamento do agente, basta editar este arquivo.

## 1. Escolher o tema

### Dia da semana

| Dia | O que escrever | `cat` | `kind` |
|---|---|---|---|
| Segunda | Notícia da Zona Leste de SP | Núcleo Leste SP | Notícia |
| Quarta | Notícia de Peruíbe e do litoral sul | Núcleo Peruíbe | Notícia |
| Sexta | Guia: semana sim, semana não, um guia de região (Zona Leste ou Peruíbe, alternando) e um guia de cooperativa ou da marca | conforme o tema | Guia |

Se existir `PAUTA.md` na `main` com tema marcado para hoje, a pauta vence esta tabela.

### Editorias de notícias

Dentro da região do dia, use a editoria que está há mais tempo sem post (veja o campo `editoria` dos posts e dos PRs abertos). Se não houver notícia nova boa nessa editoria, passe para a próxima da lista.

**Zona Leste de SP (Fazenda Aricanduva e arredores)**

| `editoria` | O que entra |
|---|---|
| Transporte | Metrô (Linha 2-Verde até a Penha, Linha 15-Prata, Linha 21-Vinho), BRT Radial Leste, CPTM (linhas 11 e 12), ônibus e terminais |
| Obras e bairro | Avenida Aricanduva, viadutos, parques novos, drenagem e piscinões, iluminação, zeladoria |
| Moradia | Programas habitacionais, entregas de moradia, regras de financiamento público, valorização dos bairros |
| Saúde e educação | Hospitais, UBS, AMA, escolas, creches, ETEC, Fatec e cursos gratuitos |
| Emprego e comércio | Vagas, novos comércios, shoppings da região (Aricanduva, Itaquera, Tatuapé), feiras de emprego |
| Lazer e cultura | Parques, CEUs, eventos, shows, programação de fim de semana, Neo Química Arena |

**Peruíbe e litoral sul**

| `editoria` | O que entra |
|---|---|
| Transporte e estradas | Trem Santos–Peruíbe–Cajati, rodovias (Padre Manoel da Nóbrega, Régis Bittencourt), ônibus intermunicipais |
| Obras e serviços | Saneamento, pavimentação, saúde, escolas, orla, serviços da Prefeitura |
| Turismo e eventos | Temporada, Réveillon, Carnaval, festas da cidade, agenda do mês |
| Natureza | Juréia-Itatins, praias, trilhas, cachoeiras, qualidade da água das praias (Cetesb) |
| Economia e emprego | Comércio, vagas, investimentos, crescimento da cidade, mercado de imóveis no litoral |
| Morar no litoral | Custo de vida, mudança para o litoral, qualidade de vida, serviços para quem mora o ano todo |

**Guias de cooperativa e da marca** (sexta, semana sim, semana não)

| `editoria` | Exemplos |
|---|---|
| Cooperativa | Como funciona, Lei 5.764/71, assembleias, direitos e deveres, correção pelo IPCA, planejamento para a aquisição |
| Marca | "Casa Fort é confiável?", como funciona a Casa Fort, devolução de valores, os núcleos Peruíbe e Zona Leste |

### Não repetir

Antes de escolher, liste os temas de `posts/` (inclusive os com `draft: true`) e dos PRs abertos (`gh api repos/casafortsp/casafort-blog/pulls`). Não escreva sobre algo que já está lá, a não ser que haja fato novo; nesse caso, diga no texto o que mudou desde o post anterior.

## 2. Pesquisar e checar os fatos

- Notícia: só fatos dos últimos 14 dias. Busque primeiro nas fontes oficiais (Prefeitura de São Paulo, Prefeitura de Peruíbe, Governo do Estado, Agência SP, Metrô, CPTM, SPTrans, Artesp, Cetesb) e depois na imprensa (G1, Folha, Estadão, Diário do Litoral, A Tribuna).
- Abra e leia cada fonte antes de escrever. Cada número, data e nome precisa vir de uma fonte aberta; confira em uma segunda fonte quando houver.
- Se não achar o dado, não cite. Nunca invente prazos, preços, número de famílias ou entregas da Casa Fort.
- Posts da marca: fatos só do site oficial casafortsp.com.br, do Estatuto e dos posts que já estão no repositório.

## 3. Escrever

Siga o README (formato, campos, blocos HTML) e estas regras:

- **Palavras:** "adquirir um imóvel" / "aquisição", nunca "comprar" / "compra" para o imóvel. Nunca cite CDC, Súmula 602 do STJ, Procon, Reclame Aqui ou outros sites de reclamação. Não fale mal de concorrentes.
- **Tom:** jornalístico, simples e confiante. Fato principal na abertura (`<p class="lede">`), depois contexto, e no fim o que muda para o leitor.
- **Tamanho:** 600 a 1.000 palavras, 3 a 5 `<h2>`, parágrafos curtos.
- **SEO da marca (todo post):** `kw` com a palavra-chave do tema e "Casa Fort cooperativa habitacional"; "CASA FORT Cooperativa Habitacional" no primeiro parágrafo e no parágrafo final (2 vezes ou mais no corpo, sem exagero); "Casa Fort" na `desc` quando couber; pelo menos um `<h2>` ou uma pergunta do `faq` citando a Casa Fort.
- **SEO do tema:** nome do bairro ou da cidade no `title` e no `seo` (até 60 caracteres); `desc` até 160 caracteres com a palavra-chave no começo; `faq` com 3 a 5 perguntas que as pessoas realmente buscam no Google sobre o assunto.
- **Links internos:** 1 a 3 links `/slug/` só para posts publicados (sem `draft: true`), porque links para rascunhos somem no build.
- **Fontes:** `src` com todas as fontes consultadas, no formato "Nome (dd/mm/aaaa)" e URL.
- **Campo `editoria`:** sempre preencher com um dos nomes das tabelas acima.
- **Imagens:** campo `imagens` com a capa e 1 imagem de corpo (2 se passar de 4 minutos de leitura), como explica o README em "Imagens feitas no ChatGPT". Além disso, pelo menos 1 ilustração própria no corpo (`<figure class="info">`, SVG nas cores do site, `alt` descritivo) quando o assunto tiver dados, mapa ou etapas.
- **Rascunho:** posts de `editoria` Cooperativa ou Marca (aquisição, confiabilidade, devolução, como funciona) entram com `"draft": true`. Eles só vão ao ar quando o Luiz decidir no painel. Notícias e guias de região entram sem `draft`.

## 4. Conferir antes do PR

- Rode `node build.mjs` sem erro.
- Procure no texto "compr", "CDC", "súmula", "Procon" e "Reclame": nada disso pode aparecer (exceto compras literais da cooperativa, como terreno).
- Confira `seo` ≤ 60, `desc` ≤ 160, `kw`, `faq`, `src`, `editoria`, `imagens`.

## 5. No corpo do PR

- Resumo do post, editoria escolhida e por quê.
- Onde aparece "Casa Fort cooperativa habitacional".
- **O que conferir:** lista dos números e datas do texto, cada um com a fonte, para o Luiz revisar rápido.
- Se o post entrou como rascunho, diga isso na primeira linha.
