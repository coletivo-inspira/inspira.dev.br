# Pendências Históricas e Curadoria Aberta

Por compromisso com rigor documental, o hub do Coletivo Inspira não preenche lacunas de memória com datas inventadas, premiações não comprovadas ou conexões presumidas entre projetos de épocas diferentes.

Este documento lista **todas as pendências abertas** que precisam de validação direta com os fundadores e a equipe antes da publicação definitiva em produção.

---

## 1. Marcos históricos e confirmações pendentes

| Iniciativa / Registro | Slug / ID | O que já está comprovado | O que precisa ser confirmado pela equipe |
| --- | --- | --- | --- |
| **Festa Inspira (ingresso físico)** | `festa-inspira` / `arq-festa-ingresso` | Playlist datada `INSPIRA - BONITO MS` de **5 de julho de 2016** (`arq-festa-playlist`); ingresso físico impresso marcando **16/07 às 22h no Sítio Água Santa**, em Bonito-MS. | Confirmar o **ano exato** da edição correspondente ao ingresso físico de 16/07 às 22h no Sítio Água Santa (2016 ou outro ano). |
| **Taroré** | `tarore` / `arq-tarore` | Nome citado na memória interna do grupo e ligado a Bonito-MS. Mantido obrigatoriamente com status **`"A confirmar"`** e nível epistêmico **`"hipotese-historica"`** (proibido marcar como `"Ativo"`). | Confirmar se o projeto existiu com esse nome, período exato, formato, pessoas envolvidas, situação atual e eventual acervo fotográfico. |
| **Cinema e sessões de filmes** | `cinema-e-sessoes-de-filmes` / `arq-cinema-sessoes` | Realização de sessões coletivas e independentes de filmes em Bonito-MS (`memoria-relatada`). | Confirmar se houve um **nome oficial** de mostra ou cineclube, local das sessões, período/ano e curadoria dos títulos exibidos. |
| **Desapego** | `desapego` / `arq-desapego` | Encontros comunitários de troca, garimpo e circulação de roupas, livros e objetos em Bonito-MS (`memoria-relatada`). | Confirmar datas/anos das edições, locais onde aconteceram e se há registros fotográficos autorizados. |
| **Passeios e experiências em Bonito** | `passeios-e-experiencias-em-bonito` / `arq-passeios-bonito` | Vivências em grupo pelos rios e paisagens de Bonito-MS como base afetiva do coletivo, sem atribuição de roteiros comerciais não documentados. | Confirmar períodos específicos e validar quais vivências fazem parte do acervo histórico comunitário. |
| **Desafio Liga Jovem** | `desafio-liga-jovem` / `arq-liga-jovem` | Participação ligada ao coletivo em **agosto de 2024** (`fato-comprovado`), registrada estritamente pela experiência formativa e de prototipação, **sem reivindicação de premiação ou colocação final**. | Confirmar apenas se a equipe deseja acrescentar detalhes da proposta apresentada em agosto de 2024 ou fotos autorizadas do processo (mantendo a regra de não inventar prêmio/colocação). |
| **Fotografias locais preservadas** | `arq-rio-formoso-raiz` (`image1.png`) e `arq-encontro-bonito-cultura` (`image2.png`) | Imagens originais preservadas no repositório local em `public/image/`. | Confirmar o **ano exato da captura** de ambas as fotos e contextualizar o evento/momento específico de `image2.png` (atualmente marcados como `"Ano a confirmar"`). |

---

## 2. Separação de frentes sem vínculo histórico presumido

O código e os textos do catálogo mantêm separação explícita entre memórias anteriores e frentes atuais enquanto não houver confirmação documental de ligação entre elas:

- **Yoga em Bonito (`yoga-em-bonito`) × Respira & Inspira (`respira-e-inspira`):**
  - *Situação no código:* não aparecem em `relatedSlugs` um do outro e ambos trazem `epistemicNote` explicitando ausência de vínculo histórico presumido.
  - *Validação pendente:* confirmar com a equipe se são iniciativas totalmente independentes ou se houve alguma transição real documentada.
- **Mulheres Viajantes (`mulheres-viajantes`) × Rede InspireELAS (`rede-inspireelas`):**
  - *Situação no código:* mantidos separados em `relatedSlugs`, na página `/social/` e nos Capítulos 03 e 06, sem presumir continuidade.
  - *Validação pendente:* confirmar se houve relação histórica direta ou se devem permanecer como frentes distintas.
- **Coletivo Cuida (`coletivo-cuida`):**
  - *Situação no código:* descrito exclusivamente em nível institucional (`"Rede de acolhimento"`), sem vínculo histórico prévio presumido e **sem exposição de dados pessoais ou clínicos** (nenhum nome de paciente, prontuário, diagnóstico, telefone ou CPF).
  - *Validação pendente:* revisar escopo institucional público autorizado para divulgação antes de ir ao ar.

---

## 3. Iniciativas usando "Representação editorial" no lugar de fotos

Apenas **3 registros** no Arquivo Vivo (`src/data/archive.ts`) possuem fotografia local autorizada (`image1.png`, `image2.png`, `image3.png`). Por isso:

- Apenas **1 iniciativa** usa fotografia local diretamente como capa: **`carnaboia`** (`arq-carnaboia-oficinas` → `/image/image3.png`).
- Outras **2 iniciativas** possuem fotografia local na galeria vinculada do Arquivo Vivo, mas exibem **`"Representação editorial"`** como capa (`coverMediaId`):
  - **`festa-inspira`** (capa `arq-festa-ingresso`; possui `/image/image2.png` em `arq-encontro-bonito-cultura`).
  - **`passeios-e-experiencias-em-bonito`** (capa `arq-passeios-bonito`; possui `/image/image1.png` em `arq-rio-formoso-raiz`).
- Todas as demais **20 iniciativas** utilizam exclusivamente `<EditorialPlate />` (`type: "editorial-representation"`) na capa e no Arquivo Vivo por ausência de fotografias ou vídeos autorizados no repositório local:
  1. `canto-dos-passaros` (`arq-canto-passaros`)
  2. `olhares` (`arq-olhares-ensaio`)
  3. `hudi-pages` (`arq-hudi-pages`)
  4. `projeto-inspira-2020` (`arq-projeto-2020-capa`)
  5. `tarore` (`arq-tarore`)
  6. `coletivo-cuida` (`arq-coletivo-cuida`)
  7. `yoga-em-bonito` (`arq-yoga-bonito`)
  8. `mulheres-viajantes` (`arq-mulheres-viajantes`)
  9. `cinema-e-sessoes-de-filmes` (`arq-cinema-sessoes`)
  10. `desafio-liga-jovem` (`arq-liga-jovem`)
  11. `meu-bloquinho` (`arq-meu-bloquinho`)
  12. `desapego` (`arq-desapego`)
  13. `guavira-photo` (`arq-guavira-photo`)
  14. `respira-e-inspira` (`arq-respira-inspira`)
  15. `rede-inspireelas` (`arq-inspire-elas`)
  16. `lino` (`arq-lino`)
  17. `vitrine-inspira` (`arq-vitrine-inspira`)
  18. `lino-b2b` (`arq-lino-b2b`)
  19. `presenca-negocios-locais` (`arq-negocios-locais`)
  20. `producao-cultural-eventos` (`arq-producao-cultural`)

---

## 4. Campos ocultados nas fichas `/projetos/[slug]/` aguardando curadoria

A função `getInitiativeView(slug)` (`src/domain/catalog.ts`) filtra automaticamente as 8 seções possíveis da ficha (`oQueE`, `porQueNasceu`, `comoFunciona`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `situacaoAtual`, `proximosPassos`) via `visibleSectionKeys`, ocultando na interface qualquer bloco ainda vazio para evitar fichas com espaços em branco ou preenchimento artificial.

Abaixo estão os campos atualmente **omitidos** em cada ficha aguardando apuração editorial:

| Slug | Seções visíveis atualmente | Seções ocultadas aguardando curadoria |
| --- | --- | --- |
| `canto-dos-passaros` | `oQueE`, `porQueNasceu`, `comoFunciona`, `situacaoAtual`, `proximosPassos` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos` |
| `olhares` | `oQueE`, `porQueNasceu`, `comoFunciona`, `situacaoAtual`, `proximosPassos` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos` |
| `hudi-pages` | `oQueE`, `porQueNasceu`, `comoFunciona`, `oQueConstruimos`, `situacaoAtual`, `proximosPassos` | `comoAconteceu`, `oQueAprendemos` |
| `festa-inspira` | `oQueE`, `porQueNasceu`, `comoFunciona` (*Como funcionava*), `comoAconteceu`, `oQueAprendemos`, `situacaoAtual` | `oQueConstruimos`, `proximosPassos` |
| `projeto-inspira-2020` | `oQueE`, `porQueNasceu`, `comoFunciona` (*Como funcionava*), `comoAconteceu`, `situacaoAtual` | `oQueConstruimos`, `oQueAprendemos`, `proximosPassos` |
| `carnaboia` | `oQueE`, `porQueNasceu`, `comoFunciona`, `oQueConstruimos`, `situacaoAtual` | `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `tarore` | `oQueE`, `situacaoAtual`, `proximosPassos` | `porQueNasceu`, `comoFunciona`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos` |
| `coletivo-cuida` | `oQueE`, `porQueNasceu`, `comoFunciona`, `situacaoAtual` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `yoga-em-bonito` | `oQueE`, `comoFunciona` (*Como funcionava*), `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `mulheres-viajantes` | `oQueE`, `comoFunciona` (*Como funcionava*), `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `cinema-e-sessoes-de-filmes` | `oQueE`, `porQueNasceu`, `comoFunciona` (*Como funcionava*), `situacaoAtual` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `passeios-e-experiencias-em-bonito` | `oQueE`, `porQueNasceu`, `situacaoAtual` | `comoFunciona`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `desafio-liga-jovem` | `oQueE`, `comoAconteceu`, `oQueAprendemos`, `situacaoAtual` | `porQueNasceu`, `comoFunciona`, `oQueConstruimos`, `proximosPassos` |
| `meu-bloquinho` | `oQueE`, `porQueNasceu`, `comoFunciona`, `situacaoAtual` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `desapego` | `oQueE`, `porQueNasceu`, `situacaoAtual` | `comoFunciona`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `guavira-photo` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `respira-e-inspira` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `rede-inspireelas` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `lino` | `oQueE`, `porQueNasceu`, `comoFunciona`, `situacaoAtual` | `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `vitrine-inspira` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `lino-b2b` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `presenca-negocios-locais` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
| `producao-cultural-eventos` | `oQueE`, `comoFunciona`, `situacaoAtual` | `porQueNasceu`, `oQueConstruimos`, `comoAconteceu`, `oQueAprendemos`, `proximosPassos` |
