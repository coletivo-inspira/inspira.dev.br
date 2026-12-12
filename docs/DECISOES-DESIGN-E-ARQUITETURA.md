# Decisões de Design e Arquitetura

Este documento registra as escolhas visuais, narrativas e de arquitetura adotadas na construção do hub público do Coletivo Inspira (`inspira.dev.br`). Tudo aqui reflete diretamente o código implementado no repositório — sem promessas futuras vendidas como prontas.

> **Status de publicação e modo de operação:** nenhuma alteração deste ciclo foi publicada em produção até o momento (`CNAME` permanece `inspira.dev.br`). Todo o portal opera em prévia local gerada por exportação estática (`output: "export"` em `next.config.js`), com leitura ao vivo opcional no navegador via Supabase (`src/lib/catalogLive.ts` + `CatalogProvider`) e fallback automático para os dados estáticos versionados quando sem credenciais. Para detalhes de implantação, consulte `docs/SUPABASE-SETUP-PT.md`.

---

## 1. Precedência estrita do Brand Book

A identidade visual do portal obedece estritamente ao Brand Book oficial (`https://brandbook.inspira.dev.br/` e `brand-book/index.html`) e à memória de interface registrada em `.interface-design/system.md`. Direções genéricas de design (dark mode, glassmorphism de painel, paletas escuras ou tipografias decorativas fora do sistema) são explicitamente descartadas.

### 1.1 Sistema de cores (regra 60-30-10)

Definido em `src/app/globals.css`:

- **60% claro (respiro e superfície):** off-white `--color-bg-primary` (`#F7F7F4` / `--color-offwhite`) com malha pontilhada de 1px a cada `22px` (`radial-gradient(rgba(19, 56, 36, 0.16) 1px, transparent 1px)` / classe `.surface-dot-grid`).
- **30% arquitetura (tinta, contorno e módulos):** verde floresta `--color-forest` (`#133824`) para textos, bordas e blocos de contraste; menta `--color-mint` (`#A3E5C2`, também em `.surface-mint-dot-grid`) e lima `--color-lime` (`#BAFF29`) para superfícies modulares e destaque estrutural.
- **10% ação e status (acentos pontuais):** mostarda `--color-mustard` (`#E5A93C`), laranja `--color-orange` (`#F05D23`) e rosa `--color-pink` (`#E5007C`) restritos a CTAs, tags de status, selos e acentos localizados.

As variações temáticas do Brand Book (`base`, `solar`, `pop`, `tropical`) aparecem apenas como paletas catalogadas dentro de pranchas editoriais (`<EditorialPlate />`, em `src/components/EditorialPlate/EditorialPlate.module.css`) para diferenciar frentes de projeto e documentos históricos. A base da home e das páginas institucionais permanece na fundação clara.

### 1.2 Tipografia

Carregada localmente em `src/app/layout.tsx` via `next/font/local` (sem dependências externas em runtime e **sem uso de `Palm Beach.ttf`** em `src/`):

- **Display (`--font-display`):** `Syne` (`src/fonts/syne-latin.woff2`, pesos `700` e `800`), entrelinha justa (`1.0` a `1.1`) e alinhamento à esquerda.
- **Corpo (`--font-body`):** `DM Sans` (`src/fonts/dm-sans-latin.woff2`, pesos `400` a `700`), entrelinha aberta (`1.6` no corpo padrão).
- **Monospace tabular (`--font-mono` / `.font-mono-tabular`):** `ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace` com `font-variant-numeric: tabular-nums` para códigos de acervo, datas, badges e métricas.

### 1.3 Símbolos, componentes de marca e acabamento tátil

- **`<InspiraLogo />` (`src/components/Logo/InspiraLogo.tsx`):** SVG vetorial inline oficial `+INSPIRA COLETIVO` (bloco `+` em `#BAFF29`, letras em `#133824`, nós e alças em `#A3E5C2`), com variantes `full`, `transparent` e `badge`, além de props `animated` e `showSubtitle`. Substitui rasters antigos.
- **`<InspiraOrb />` (`src/components/InspiraOrb/InspiraOrb.tsx`):** assinatura de rede do ecossistema Inspira renderizada em `<canvas>` com contorno orgânico que reage à proximidade do cursor e aponta de volta para o hub (`/`).
- **`<DotTrail />` (`src/components/DotTrail/DotTrail.tsx`):** rastro discreto alinhado à malha pontilhada de `22px` em `#A3E5C2`, ativo apenas para ponteiro de mouse (`pointerType === "mouse"`).
- **Geometria e contraste:** bordas nítidas (`1px` hairline `rgba(19, 56, 36, 0.16)` ou contornos sólidos `2px solid #133824`) combinadas a sombras sólidas deslocadas (`--shadow-inspira-soft: 4px 4px 0 rgba(19, 56, 36, 0.12)`, `--shadow-inspira-lime: 4px 4px 0 #baff29`, `--shadow-sm/md/lg`). Sem dark mode e sem glassmorphism.
- **Acessibilidade e movimento reduzido:** `@media (prefers-reduced-motion: reduce)` em `src/app/globals.css`, `Hero.module.css`, `SectionHistory.module.css`, `InspiraOrb.tsx` e `DotTrail.tsx` desliga animações contínuas, rotação do selo e scroll suave forçado.

---

## 2. Metáfora das águas e correntezas do Rio Formoso

A narrativa visual e textual conecta as raízes em **Bonito-MS** ao movimento em **Belo Horizonte-MG** por meio da metáfora prática das águas e correntezas do **Rio Formoso**:

- **Na home (`src/components/SectionHistory/SectionHistory.tsx`):** um mapa topográfico SVG desenha curvas de nível, correntezas tracejadas e a rota contínua entre Bonito-MS e Belo Horizonte-MG animada conforme a rolagem (`--route`), acompanhada da frase-síntese *“Seguimos fortes como as correntezas do Rio Formoso.”*
- **No Manifesto (`src/app/manifesto/page.tsx`) e na História (`src/app/historia/page.tsx`):** conectores fluviais em SVG articulam a passagem dos 7 capítulos (`#capitulo-01` a `#capitulo-07`), traduzindo continuidade sem apagar as origens no interior sul-mato-grossense.
- **Nas pranchas editoriais (`src/components/EditorialPlate/EditorialPlate.tsx`):** o motivo visual `"correntezas"` representa fluxos de cuidado, escuta e conexão territorial quando não há foto local autorizada.

---

## 3. Arquitetura modular e fluxo de dados (`codebase-design`)

Para evitar duplicação de textos, datas conflitantes e regras espalhadas pelos componentes, o catálogo foi estruturado em torno de um módulo profundo e de um seam único de mídia:

- **Contrato de domínio (`src/domain/types.ts`):** define `InitiativeRecord`, `ArchiveItem`, `HistoryChapter`, `InitiativeKind`, `InitiativeStatus`, `EpistemicLevel`, `Territory`, `ArchiveCategory` e `MediaOrigin`.
- **Módulo profundo (`src/domain/catalog.ts`):** concentra toda a lógica de consulta, cruzamento e filtragem:
  - `getCatalogSnapshot()` — visão consolidada das 23 iniciativas, do acervo e dos 7 capítulos.
  - `listInitiatives(filters?)` — filtragem por taxonomia (`kind`), pilar (`pillar`), território (`territory`), status (`status`) e destaque na home (`featuredOnHome`).
  - `getInitiativeView(slug)` — resolve capa, galeria vinculada no Arquivo Vivo, iniciativas relacionadas, capítulos correspondentes, `visibleSectionKeys` (omitindo automaticamente seções vazias) e `howItWorksLabel` (`"Como funciona"` vs `"Como funcionava"` para registros históricos/concluídos).
  - `listArchiveRecords(filters?)` — retorna registros filtráveis por projeto, período (`yearDisplay`), território e categoria, além das facetas ordenadas para os filtros combináveis.
  - `getArchiveEventSequence(itemId)` — resolve navegação anterior/próxima dentro do mesmo `eventGroupId` para o lightbox.
  - `listHistoryChapters()` — ordena os 7 capítulos da exposição histórica.
- **Seam único de mídia (`src/domain/mediaAdapter.ts`):** `resolveMedia(media: MediaOrigin)` centraliza a resolução de caminhos locais (aplicando `withBasePath`), pranchas editoriais e fontes externas curadas, bloqueando em tempo de execução URLs temporárias do Google Photos (`lh*.googleusercontent.com`, `googleusercontent.com`, `photos.google.com`, `photos.app.goo.gl`).
- **Fontes versionadas de dados (fallback e seed):** `src/data/initiatives.ts` (23 iniciativas), `src/data/archive.ts` (27 itens do Arquivo Vivo) e `src/data/chapters.ts` (7 capítulos narrativos), espelhados de forma idempotente em `supabase/migrations/20261212120110_seed_catalog.sql`.
- **Camada ao vivo + fallback estático (`src/lib/catalogLive.ts`, `src/components/CatalogProvider/CatalogProvider.tsx`, `src/lib/supabase/`):**
  - Na hidratação inicial e quando `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` não estão configuradas (ou se a rede/banco estiver indisponível), o portal usa integralmente `getCatalogSnapshot()` sem erros.
  - Com o Supabase configurado e populado, o cliente busca capítulos, iniciativas públicas, acervo publicado e vínculos via `anon key` respeitando RLS, atualizando todas as páginas públicas imediatamente após edições ou aprovações no `/admin/`.
  - `getInitiativeHref(slug)` direciona os 23 slugs estáticos para `/projetos/[slug]/` e novas iniciativas dinâmicas aprovadas para `/projetos/ver/?slug=<slug>`.
- **Adapters de compatibilidade:** `src/data/hub.ts` (vitrine da home `projects`, `solutionsOffers`, `pillars`, `participationPaths`), `src/data/events.ts` (`culturalEvents`) e `src/data/impact.ts` (`impactMetrics`) derivam seus dados diretamente do catálogo ativo, garantindo que nenhuma página mostre números ou descrições divergentes.

### Rotas alimentadas pelo catálogo e rotas autenticadas

- `/` — Hub principal (`HomePageClient`: Hero, ImpactStrip, SectionPillars, ProjectsSection, AgendaCultural, SectionHistory, SectionParticipation, SectionCommunity).
- `/manifesto/` — Voz, atitude e oito valores do coletivo.
- `/historia/` — Exposição em 7 capítulos (`#capitulo-01` a `#capitulo-07`, `HistoriaLiveClient` + `<HistoryTimeline />` fixa) com quadro de rigor histórico e transparência.
- `/arquivo-vivo/` — Galeria filtrável por projeto, ano/período, categoria e território, com paginação progressiva e lightbox sequencial por `eventGroupId` (`ArchiveGalleryClient` + `ArchiveLightbox`).
- `/projetos/` — Diretório completo das iniciativas (`ProjectsDirectoryClient`) com legenda taxonômica e filtros combináveis.
- `/projetos/[slug]/` — Ficha estática dedicada para cada uma das 23 iniciativas base (`generateStaticParams`, `dynamicParams = false`).
- `/projetos/ver/` — Ficha estática com `<Suspense>` (`ProjectDetailQueryClient`, leitura de `?slug=...`) para iniciativas aprovadas dinamicamente após o build estático.
- `/cultura/`, `/tecnologia/` e `/social/` — Páginas temáticas por pilar (`PillarShowcase`).
- `/solucoes/` — Separação explícita entre produto gratuito para a comunidade e serviços comerciais contratáveis.
- `/entrar/` — Autenticação via Supabase Auth (Link Mágico por e-mail e Google OAuth com PKCE) e aviso claro no modo fallback estático (`AuthPanel`).
- `/membro/` — Portal de Membros (`MemberPortalClient`): envio de novas iniciativas, inscrição em projetos sociais e manifestação de interesse (todos entrando como `Pendente`, com dados pessoais isolados por RLS).
- `/admin/` — Painel Administrativo (`AdminPanelClient`): protegido por verificação de papel `admin` na UI e pelas políticas de RLS (`public.is_admin()`) no Postgres, com 6 abas (Capítulos, Iniciativas, Arquivo Vivo & Storage, Vínculos, Aprovações e Usuários & Papéis) seguindo rigorosamente a paleta clara e o Brand Book do coletivo.

### Segurança, RLS e curadoria de Storage

- **Separação de papéis e privacidade:** o trigger `on_auth_user_created` cria novos perfis sempre como `member`, enquanto `prevent_non_admin_role_change` impede elevação de privilégio pelo cliente. Políticas RLS em `supabase/migrations/20261212120106_rls_and_storage.sql` garantem que `member_registrations` (inscrições e manifestações de interesse) nunca seja exposto publicamente nem a outros membros, e que `service_role` nunca exista no cliente.
- **Sanitização de mídia e bloqueio de sensíveis (`src/lib/mediaSanitizer.ts`):** uploads para o bucket `arquivo-vivo` aceitam apenas JPEG, PNG, WebP e PDF (validados por *magic bytes*), removem automaticamente marcadores EXIF/APP1..APP15 e chunks textuais PNG/WebP antes do envio e exigem autorização de uso, procedência, grau de confirmação e declaração anti-dados sensíveis (validados também pela constraint `archive_publish_guardrail` no Postgres).

---

## 4. Preservação de registros históricos e representações editoriais

O portal preserva no repositório local três registros fotográficos históricos originais em `public/image/`:

- `/image/image1.png` (`arq-rio-formoso-raiz` e Hero) — fotografia de infância dos fundadores em Bonito-MS.
- `/image/image2.png` (`arq-encontro-bonito-cultura` e `SectionHistory`) — fotografia da bandeira com as inscrições `AMOR` e `COLETIVO`.
- `/image/image3.png` (`arq-carnaboia-oficinas`, capa de `carnaboia` e `SectionHistory`) — mosaico de oficinas e bastidores do Carnabóia em Bonito-MS.

Essas imagens são marcadas com `preserveVintage: true` em `src/data/archive.ts` e exibidas em `<EditorialPlate />` com `object-fit: contain`, moldura pontilhada neutra e selo de preservação — sem filtros modernos, recorte destrutivo nem restauração artificial.

Para todas as demais entradas sem fotografia autorizada disponível no repositório local, é proibido usar fotos genéricas de banco de imagens ou links efêmeros. No lugar disso, `<EditorialPlate />` renderiza uma prancha gráfica própria (`type: "editorial-representation"`) com o selo explícito **"Representação editorial"** (ou o marcador temporal equivalente no card) e o componente `<EpistemicBadge />` sinaliza o grau de evidência (`Fato comprovado`, `Memória relatada` ou `Hipótese histórica`).

---

## 5. Taxonomia e separação entre gratuito e comercial

Todas as 23 entradas de `src/data/initiatives.ts` são classificadas em cinco tipos explícitos (`InitiativeKind`):

1. **`projeto`** — Frentes comunitárias, culturais, de cuidado e diversidade (`canto-dos-passaros`, `olhares`, `tarore`, `coletivo-cuida`, `mulheres-viajantes`, `guavira-photo`, `respira-e-inspira`, `rede-inspireelas`).
2. **`produto`** — Ferramentas digitais abertas e gratuitas (`hudi-pages`, `lino`, `vitrine-inspira`).
3. **`evento`** — Festas, oficinas, sessões e encontros presenciais (`festa-inspira`, `carnaboia`, `yoga-em-bonito`, `cinema-e-sessoes-de-filmes`, `passeios-e-experiencias-em-bonito`, `meu-bloquinho`, `desapego`).
4. **`iniciativa-historica`** — Marcos documentais da trajetória (`projeto-inspira-2020`, `desafio-liga-jovem`).
5. **`servico-comercial`** — Ofertas contratáveis que ajudam a sustentar o ecossistema (`lino-b2b`, `presenca-negocios-locais`, `producao-cultural-eventos`).

Na rota `/solucoes/`, essa fronteira aparece em dois blocos separados:
- **1 · Ferramenta comunitária gratuita:** `HUDI Pages`, 100% gratuito e aberto no GitHub Pages (`https://coletivo-inspira.github.io/hudi-pg/`).
- **2 · Serviços comerciais B2B e produção cultural:** `LINO e soluções B2B`, `Presença digital para negócios locais` e `Produção cultural e identidade de eventos`, contratáveis por conversa direta via canais oficiais.

---

## 6. Prévia local (sem publicação em produção)

O projeto gera saída estática na pasta `out/` (`next.config.js` com `output: "export"` e `trailingSlash: true`). Como nada foi publicado em produção, qualquer conferência deve ser feita localmente:

```bash
# 1. Gerar o build estático em out/
npm run build

# 2. Subir um servidor estático local para navegar manualmente
npx serve out
```

Para executar a bateria automatizada completa (auditoria de privacidade/EXIF e ausência de `service_role` em `out/`, integridade de `CNAME`, verificação HTTP `200` nas rotas principais — incluindo `/entrar/`, `/membro/`, `/admin/`, `/projetos/ver/` — e nos 23 slugs, crawl de links internos, checagem em navegador headless desktop/mobile, foco por teclado, `prefers-reduced-motion`, comportamento do fallback estático e interações do `/arquivo-vivo/`):

```bash
node scripts/verify-preview.mjs
```
