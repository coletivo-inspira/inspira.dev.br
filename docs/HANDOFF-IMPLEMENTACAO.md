# Mapa Completo e Passagem de Bastão — Coletivo Inspira (`inspira.dev.br`)

**Branch de trabalho:** `feat/memoria-viva-supabase` (baseada em `main`, sem publicar em produção)  
**Data de referência:** 2026-12-12  
**Status geral:** Fase 1 concluída e verificada · Fase 2: correções do Gate 2 implementadas na branch, **aguardando revalidação automatizada e provisionamento do Supabase real**.

---

## 1. Contexto do Projeto

- **Repositório:** `d:\IA\Coletivo Inspira\inspira.dev.br` (`https://github.com/coletivo-inspira/inspira.dev.br.git`)
- **Stack:** Next.js 16 (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`), React, TypeScript, CSS Modules, Vitest + Testing Library, Playwright/CDP (`scripts/verify-preview.mjs`).
- **Deploy / Branches:**
  - `main`: publica automaticamente no GitHub Pages em `https://inspira.dev.br/` via `.github/workflows/deploy-pages.yml` (usa `CNAME` = `inspira.dev.br`). **NUNCA fazer push ou merge direto na `main` sem revisão prévia.**
  - `develop` e `homolog`: rodam CI sem publicar no Pages.
- **Brandbook (obrigatório seguir à risca):**
  - Site publicado: `https://brandbook.inspira.dev.br/`
  - Versão local no workspace: `d:\IA\Coletivo Inspira\brand-book\index.html`
  - Paleta 60-30-10 (`#F7F7F4` off-white com malha pontilhada, `#133824` forest, `#BAFF29` lime, `#A3E5C2` mint, `#E5A93C` mustard, `#F05D23` orange, `#E5007C` pink), tipografia `Syne` + `DM Sans` + monospace tabular, sem excesso de cards arredondados.
- **Skills de referência:** `codebase-design` (módulos profundos e seams), `frontend-design` (direção estética editorial, evitar visual genérico) e `interface-design` (hierarquia, tokens, estados).

---

## 2. Fase 1 — Memória, Manifesto, História, Arquivo Vivo e Portfólio (CONCLUÍDA E VERIFICADA)

Todo o conteúdo e estrutura da Fase 1 está implementado e validado:

- **Rotas implementadas e preservadas:**
  - `/` (Home integrada com vitrine, frentes, agenda cultural, resumo da história, GitHub e participação)
  - `/manifesto/` (reformulado a partir do texto-base autoral: *"Antes de sermos coletivo, a gente já era movimento... Seguimos fortes como as correntezas do Rio Formoso"*)
  - `/historia/` (exposição cultural digital com os 7 capítulos `#capitulo-01`..`#capitulo-07`, quadro de rigor histórico e **linha do tempo fixa `HistoryTimeline`** com marcador verde-limão que "pula" entre etapas via `cubic-bezier(0.34, 1.56, 0.64, 1)`, scrollspy em `requestAnimationFrame`, barra horizontal rolável no mobile `<=959px` e campo `timelineMark` em `src/data/chapters.ts`)
  - `/arquivo-vivo/` (mosaico editorial assimétrico, filtros combináveis por projeto/ano/território/categoria, carregamento progressivo, suporte a vídeo e Lightbox `<dialog>` acessível por teclado)
  - `/projetos/` e `/projetos/[slug]/` (**23 iniciativas** estáticas com template adaptativo que oculta seções vazias)
  - `/cultura/`, `/tecnologia/`, `/social/`, `/solucoes/` (diferenciação clara entre projetos, produtos, eventos, iniciativas históricas e serviços comerciais)
- **Fonte única de conteúdo:** `src/domain/types.ts`, `src/domain/catalog.ts`, `src/domain/mediaAdapter.ts`, `src/data/chapters.ts`, `src/data/initiatives.ts`, `src/data/archive.ts`.
- **Rigor editorial e visual:** selos epistêmicos (`EpistemicBadge`: fato comprovado, memória relatada, hipótese histórica) e pranchas tipográficas identificadas como `"Representação editorial"` (`EditorialPlate`) onde ainda não há foto autorizada.
- **Documentação gerada:** `docs/DECISOES-DESIGN-E-ARQUITETURA.md`, `docs/PENDENCIAS-HISTORICAS.md`, `docs/MANUTENCAO-ACERVO.md`, `docs/CONTENT-GUIDE.md`.

### Resultados de verificação observados diretamente no estado atual
- `npm run typecheck` (`tsc --noEmit`): **PASS** (`0` erros).
- `npm test` (`vitest run`): **PASS** (`18` arquivos de teste, `107/107` testes passando — incluindo os novos testes de Fase 2).
- `$env:UV_THREADPOOL_SIZE = "1"; npm run build`: **PASS** (`38/38` páginas estáticas exportadas em `out/`).
- `node scripts/verify-preview.mjs` (fora do sandbox): **PASS** (`CNAME` íntegro em `inspira.dev.br`, `366` arquivos auditados sem EXIF/segredos em `out/`, `36` rotas retornando `200 OK`, `34` links internos verificados, `18` rotas auditadas em desktop `1440x900` e mobile `390x844` sem overflow horizontal, `Tab` e `prefers-reduced-motion: reduce` validados, filtros/Lightbox de `/arquivo-vivo/` e checks de `/entrar/`, `/membro/`, `/admin/` e `/projetos/ver/` passando).

---

## 3. Decisões Consolidadas do Usuário

Todas as decisões abaixo foram confirmadas diretamente pelo usuário nas duas entrevistas e devem ser preservadas:

1. **Mídias desta etapa:** usar apenas imagens e documentos já presentes e autorizados no repositório local (`public/image/image1.png`, `image2.png`, `image3.png`), exibindo `"Representação editorial"` onde ainda não houver foto autorizada (proibido gerar imagens sintéticas para fatos históricos).
2. **Rotas e infraestrutura:** implementar e manter todas as 10 rotas propostas sem quebrar links já publicados, usando a infraestrutura já adotada (Next.js estático + GitHub Pages, sem alterar `CNAME` nem publicar em produção sem revisão).
3. **Sem restrições de bibliotecas/abordagem:** uso livre de bibliotecas compatíveis (foi adicionado `@supabase/supabase-js`).
4. **Projeto Supabase:** ainda não existe; o usuário vai criar o projeto. Entregar tudo pronto para conectar via `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, com `.env.example` e guia passo a passo em português (`docs/SUPABASE-SETUP-PT.md`).
5. **Formas de login:** e-mail com **link mágico** + **login com Google** (Supabase Auth, PKCE compatível com export estático).
6. **Leitura ao vivo com fallback estático:** capítulos, iniciativas e Arquivo Vivo passam a ser lidos do Supabase no navegador (client-side), refletindo alterações salvas pelo admin na hora. Manter fallback automático para os dados estáticos (`src/data/`) quando o Supabase não estiver configurado ou estiver indisponível.
7. **Fluxo de aprovação:** cadastros de membros (nova iniciativa, inscrição em projeto social, manifestação de interesse em frente/iniciativa) entram como **pendentes** até aprovação de um admin.
8. **Privacidade pós-aprovação:** dados pessoais de inscrições em projetos e manifestações de interesse permanecem **privados** (visíveis apenas ao próprio membro e a administradores). Somente **novas iniciativas aprovadas** se tornam públicas.
9. **Perfis de acesso:** **Admin** (gerencia tudo: capítulos, iniciativas, acervo, vínculos capítulo↔acervo↔iniciativas, aprovações e papéis) e **Membro** (apenas cria novos pedidos e acompanha o status atual dos próprios pedidos — sem editar/cancelar após envio nesta etapa). Autorização garantida por **RLS no Postgres**.
10. **Upload do Arquivo Vivo (Storage):** aceitar **imagens e documentos de acervo (ex.: fotos e PDFs)** pelo painel admin, exigindo autorização de uso, procedência e grau de confirmação histórica antes da publicação, removendo metadados EXIF sensíveis e bloqueando planilhas de convidados, dados financeiros, dados clínicos ou formulários preenchidos.
11. **Validação:** testes automatizados offline/mock, fallback estático, build e `scripts/verify-preview.mjs`.
12. **Idioma:** toda a comunicação e documentação voltada ao usuário em português.

---

## 4. Fase 2 — Supabase, Auth, Portal de Membros e Painel Admin (Status por Requisito e Critério)

### Prompt aprovado da Fase 2 (resumo R1–R5)
- **R1:** Configuração Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `.env.example`, sem `service_role` no front), migrações SQL em `supabase/migrations`, seed fiel ao conteúdo atual, RLS para Admin e Membro, guia em português.
- **R2:** Login por link mágico + Google Auth (PKCE em export estático), portal de Membro para criar pedidos (iniciativa, inscrição, interesse) e acompanhar status, tudo pendente até aprovação, dados pessoais privados.
- **R3:** Leitura ao vivo client-side com fallback estático, painel Admin gerenciando capítulos, histórias, iniciativas, Arquivo Vivo, vínculos capítulo↔acervo↔iniciativas, aprovações e papéis com atualização imediata.
- **R4:** Upload de fotos e PDFs do Arquivo Vivo no Supabase Storage pelo painel Admin, curadoria obrigatória (autorização, procedência, grau de confirmação), remoção de EXIF sensível e bloqueio de arquivos/termos sensíveis.
- **R5:** Preservação do site (inclusive linha do tempo fixa em `/historia/`), brandbook, regras editoriais, acessibilidade, teclado, `prefers-reduced-motion`, responsividade, sem alterar CNAME/produção, testes e `docs/` atualizados.

### Mapeamento real (Feito vs. Parcial vs. Não iniciado)

| Área / Requisito | Status | O que existe no repositório | O que falta fazer |
| --- | --- | --- | --- |
| **R1 · Schema, RLS, Seed e Guia PT** | 🟡 **Parcial** | `supabase/migrations/202612120001_initial_schema.sql`, `202612120002_rls_and_storage.sql`, `202612120003_seed_catalog.sql`, `.env.example`, `.gitignore`, `docs/SUPABASE-SETUP-PT.md`, `src/domain/sqlSeed.test.ts` | 1. Refinar constraint `archive_publish_guardrail` em `202612120001_initial_schema.sql` (`C-08a`: exigir `exif_stripped = true` sempre que não for `document` explícito ou `mediaType` for omitido com `file_mime_type` nulo).<br>2. **Ação manual do usuário:** criar projeto Supabase real, aplicar migrações/seed, configurar Auth/Google e promover 1º admin. |
| **R2 · Auth e Portal de Membro** | 🟡 **Parcial** | `src/lib/supabase/client.ts`, `auth.ts`, `types.ts`, `/entrar/` (`AuthPanel.tsx` + 6 testes), `/membro/` (`MemberPortalClient.tsx` + 5 testes), `Header.tsx` e `Footer.tsx` com links dinâmicos | Corrigir `C-03`: sanitizar `externalHref` (aceitar apenas `http:`/`https:`) em `createInitiativeSubmission` (`src/lib/supabase/queries.ts`) para bloquear `javascript:`. |
| **R3 · Leitura ao Vivo, Fallback e Painel Admin** | 🟡 **Parcial** | `src/lib/catalogLive.ts` (+ 5 testes), `CatalogProvider.tsx`, `/projetos/ver/`, páginas públicas com leitura ao vivo + fallback, `/admin/` (`AdminPanelClient.tsx` + 6 abas: `AdminChaptersTab`, `AdminInitiativesTab`, `AdminArchiveTab`, `AdminLinksTab`, `AdminApprovalsTab`, `AdminUsersTab` + 7 testes) | 1. **`C-04`:** `fetchLiveCatalogSnapshot()` (`queries.ts`) e `getInitiativeViewFromSnapshot()` (`catalogLive.ts`) não consultam nem integram a tabela `archive_initiative_links`.<br>2. **`C-03`:** sanitizar `externalHref` em `upsertInitiativeAdmin` e ao renderizar `<a href>` em `ProjectsSection.tsx`, `PillarShowcase.tsx` e `ProjectDetailClient.tsx`.<br>3. **`C-07`:** corrigir comparador de ordenação em `fetchLiveCatalogSnapshot()` para manter transitividade quando `featured_on_home` varia.<br>4. **`C-06`:** proteger `resolveMedia()` / snapshot contra linhas de `archive_items` com `media: null` ou URL bloqueada (evitar crash síncrono no render React). |
| **R4 · Upload e Curadoria no Storage** | 🟡 **Parcial** | `src/lib/mediaSanitizer.ts` (+ 9 testes), `AdminArchiveTab.tsx`, bucket `arquivo-vivo` (10 MB, JPEG/PNG/WebP/PDF) | 1. **`C-01` (ALTA):** corrigir overflow de inteiro assinado em `inspectWebpMetadataChunks` e `stripWebpMetadata` (`>>> 0` no cálculo de `chunkSize`) para eliminar risco de loop infinito (DoS) com chunk WebP malformado.<br>2. **`C-02`:** ampliar `SENSITIVE_KEYWORDS` para barrar `recibo_pix.jpg`, `comprovante`, `ficha_inscricao_preenchida.pdf` etc.<br>3. **`C-05`:** validar divergência extensão × magic bytes mesmo quando `file.type === ""`, e tratar `segmentLength < 2` em JPEG malformado.<br>4. **`C-08b`:** tornar comparação de chunks em `stripPngMetadata` case-insensitive. |
| **R5 · Integridade, Testes, Preview e Docs** | 🟡 **Parcial** | `scripts/verify-preview.mjs` atualizado e passando antes das correções acima; `docs/` completos | Adicionar testes de regressão para `C-01`..`C-08` e reexecutar todos os gates (`typecheck`, `vitest`, `build`, `verify-preview.mjs` + revisão de diff). |
| **Ambiente real (Postgres/Auth/Storage ao vivo)** | ⬜ **Não iniciado** | Guia pronto em `docs/SUPABASE-SETUP-PT.md` | Depende da criação do projeto Supabase pelo usuário e configuração de `.env.local` / GitHub Actions. |

> **Nota de conferência:** a auditoria do Gate 2 (`C-01`–`C-08b`) foi reportada pela equipe pausada com base nos arquivos atuais; o próximo agente deve inspecionar diretamente as linhas citadas em `src/lib/mediaSanitizer.ts`, `src/lib/supabase/queries.ts`, `src/lib/catalogLive.ts`, `supabase/migrations/202612120001_initial_schema.sql` e nos componentes de exibição antes de editar.

---

## 5. Checklist Ordenada de Tarefas Restantes

> Gate 2: itens 1–5 implementados com testes de regressão adicionados; item 6 ainda não comprovado. A edição foi realizada pelo GitHub, sem acesso ao diretório Windows. Os resultados da seção 2 são da execução anterior, não desta revisão. A prévia estática e os quatro comandos devem passar no CI antes da aprovação. Nenhuma publicação em produção foi autorizada.

Executar nesta ordem na branch `feat/memoria-viva-supabase`:

1. **[Implementado · validação pendente] [C-01 · Alta] Corrigir leitura de `chunkSize` WebP em `src/lib/mediaSanitizer.ts`**
   - Arquivos: `src/lib/mediaSanitizer.ts`, `src/lib/mediaSanitizer.test.ts`
   - O que fazer: aplicar `>>> 0` no `chunkSize` em `inspectWebpMetadataChunks` e `stripWebpMetadata` e garantir que `deltaOffset` avance sempre no mínimo `8` bytes (ou aborte como inválido se overflow). Adicionar teste com `chunkSize = 0xFFFFFFF8`.
   - Pronto quando: teste de regressão passa sem travar.

2. **[Implementado · validação pendente] [C-02, C-05, C-08b · Média/Baixa] Reforçar sanitizador de mídia em `src/lib/mediaSanitizer.ts`**
   - Arquivos: `src/lib/mediaSanitizer.ts`, `src/lib/mediaSanitizer.test.ts`
   - O que fazer:
     - `C-02`: incluir termos financeiros/formulários sensíveis (`recibo`, `pix`, `comprovante`, regex flexível para `ficha[\s_-]*inscricao[\s_-]*preenchida` etc.) em `SENSITIVE_KEYWORDS`.
     - `C-05`: checar extensão × magic bytes independentemente de `file.type === ""`, e rejeitar/truncar JPEG com `segmentLength < 2` antes de `APP1` para não deixar bytes `Exif` residuais.
     - `C-08b`: normalizar nome de chunk em `stripPngMetadata` (ex.: `.toLowerCase()`).
   - Pronto quando: novos testes cobrindo `recibo_pix.jpg`, `ficha_inscricao_preenchida.pdf`, JPEG renomeado como `.pdf` com `type: ""`, JPEG `segmentLength < 2` e chunk PNG minúsculo passam em `npm test`.

3. **[Implementado · validação pendente] [C-08a · Baixa] Refinar constraint `archive_publish_guardrail` na migration**
   - Arquivo: `supabase/migrations/202612120001_initial_schema.sql`
   - O que fazer: garantir que quando `media->>'type' = 'local'` e `media->>'mediaType'` for omitido (ou diferente de `'document'`) com `file_mime_type IS NULL`, `exif_stripped = true` continue exigido. Validar também `src/domain/sqlSeed.test.ts`.
   - Pronto quando: `src/domain/sqlSeed.test.ts` passa e a constraint não deixa brecha para imagem local sem `exif_stripped = true`.

4. **[Implementado · validação pendente] [C-03 · Média] Bloquear `javascript:` e protocolos inseguros em `externalHref`**
   - Arquivos: `src/lib/supabase/queries.ts`, `src/domain/mediaAdapter.ts` (ou helper compartilhado `sanitizePublicHref`), `src/components/Projects/ProjectsSection.tsx`, `src/components/PillarShowcase/PillarShowcase.tsx`, `src/components/ProjectDetail/ProjectDetailClient.tsx`, testes.
   - O que fazer: validar/rejeitar na escrita (`createInitiativeSubmission`, `upsertInitiativeAdmin`) qualquer `externalHref` fora de `http:`/`https:` (ou caminho relativo seguro `/`), e sanitizar na renderização antes de passar para `<a href>`.
   - Pronto quando: testes validam rejeição na escrita e neutralização na UI.

5. **[Implementado · validação pendente] [C-04, C-06, C-07 · Média/Baixa] Corrigir `archive_initiative_links`, ordenação e resiliência de mídia no catálogo ao vivo**
   - Arquivos: `src/lib/supabase/queries.ts`, `src/lib/catalogLive.ts`, `src/domain/types.ts`, `src/lib/catalogLive.test.tsx`
   - O que fazer:
     - `C-04`: consultar `archive_initiative_links` em `fetchLiveCatalogSnapshot()`, armazenar no snapshot e integrar esses vínculos na montagem de `gallery` em `getInitiativeViewFromSnapshot()`.
     - `C-07`: tornar o comparador de ordenação de iniciativas estritamente transitivo (comparando `featuredOnHome` / `homeOrder` e `displayOrder` de forma consistente).
     - `C-06`: validar/filtrar registros com `media` nula/inválida ou URL bloqueada ao montar o snapshot (ou proteger com fallback editorial seguro) para que nenhum erro síncrono derrube o React.
   - Pronto quando: testes de `catalogLive.test.tsx` provam vínculo via `archive_initiative_links`, ordenação consistente e resiliência com item corrompido.

6. **Revalidação completa pós-correções**
   - Rodar e confirmar saída `0` em todos:
     - `npm run typecheck`
     - `npm test`
     - `$env:UV_THREADPOOL_SIZE = "1"; npm run build`
     - `node scripts/verify-preview.mjs` (fora do sandbox, com servidor local liberado)
   - Se possível, verificar no navegador local (`/`, `/historia/`, `/arquivo-vivo/`, `/entrar/`, `/membro/`, `/admin/`) e atualizar `docs/HANDOFF-IMPLEMENTACAO.md` caso algo mude.

7. **Teste ponta a ponta em Supabase real (após o usuário criar o projeto)**
   - Com `.env.local` preenchido pelo usuário: validar login por Link Mágico e Google OAuth em `/entrar/`, envio no `/membro/`, promoção do 1º admin via SQL Editor, aprovação de iniciativa e upload de foto/PDF no `/admin/`, e reflexo imediato na leitura ao vivo em `/projetos/ver/?slug=...`, `/historia/` e `/arquivo-vivo/`.

---

## 6. Ações Manuais do Usuário (Pré-requisitos para Produção)

Seguir o passo a passo completo em [`docs/SUPABASE-SETUP-PT.md`](file:///d:/IA/Coletivo%20Inspira/inspira.dev.br/docs/SUPABASE-SETUP-PT.md):
1. Criar o projeto no Supabase (região recomendada: `South America (São Paulo)`).
2. Copiar **Project URL** e **anon / public key** (NUNCA usar `service_role` no front-end).
3. Aplicar as 3 migrações em ordem no SQL Editor ou via `supabase db push`:
   - `202612120001_initial_schema.sql`
   - `202612120002_rls_and_storage.sql`
   - `202612120003_seed_catalog.sql`
4. Configurar **Authentication → URL Configuration** com `http://localhost:3000/entrar/` e `https://inspira.dev.br/entrar/` (preservando a barra final) e configurar **Google OAuth** no Google Cloud Console + Supabase.
5. Fazer o primeiro login em `/entrar/` e rodar o `UPDATE public.profiles SET role = 'admin' WHERE email = '...';` no SQL Editor para promover o primeiro administrador.
6. Para deploy automatizado futuro no GitHub Actions, cadastrar `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` como **Repository Variables** em Settings → Actions → Variables (sem expor `service_role`).

---

## 7. Pendências Históricas e de Acervo (Não Inventar Dados)

Ver detalhes completos em [`docs/PENDENCIAS-HISTORICAS.md`](file:///d:/IA/Coletivo%20Inspira/inspira.dev.br/docs/PENDENCIAS-HISTORICAS.md):
- **Ingresso físico da Festa Inspira (`16/07 às 22h no Sítio Água Santa`):** ano exato ainda em confirmação (playlist recuperada é de `05/07/2016`). Falta também subir a fotografia original do ingresso e as fotos reais do acervo (hoje só há `image1.png`, `image2.png` e `image3.png` em `public/image/`).
- **Taroré:** manter com status `"A confirmar"` e nível `"hipotese-historica"` (proibido marcar como `"Ativo"`).
- **Separações sem vínculo presumido:** manter `Coletivo Cuida` sem vínculo histórico prévio presumido nem dados clínicos/pessoais; manter `Yoga em Bonito` separado de `Respira & Inspira`; manter `Mulheres Viajantes` separado de `Rede InspireELAS`.
- **Cinema e sessões de filmes:** não inventar nome oficial.
- **Desafio Liga Jovem (agosto/2024):** manter apenas como participação formativa, sem premiação ou classificação.

---

## 8. Armadilhas e Cuidados Técnicos

- **Build no Windows:** se `npm run build` der `EPERM: operation not permitted, mkdir` no Next 16, rodar com `$env:UV_THREADPOOL_SIZE = "1"; npm run build` (ou fora de sandbox restritivo).
- **Previsibilidade do `verify-preview.mjs`:** o script sobe um servidor HTTP local em `127.0.0.1` e abre Chromium headless; em ambientes com sandbox sem loopback local ele falha com `connect EACCES 127.0.0.1:<porta>` — executar com permissão de porta local.
- **Export estático (`output: "export"`):** NÃO criar Server Actions, Route Handlers (`/api/...`) ou `middleware.ts` do Next.js; tudo dinâmico (Auth, leitura ao vivo, Portal de Membros, Painel Admin) roda 100% client-side.
- **Segurança:** NUNCA colocar `service_role` em código cliente, `.env.example` ou variáveis `NEXT_PUBLIC_*`.
- **`basePath` e rotas:** sempre usar `withBasePath()` e `trailingSlash: true` nos links internos.
- **`CNAME` e produção:** NÃO alterar `CNAME` / `public/CNAME` (`inspira.dev.br`) e NÃO publicar na `main` sem revisão e aprovação do usuário.

---

## 9. PROMPT PARA O PRÓXIMO AGENTE

Copie e cole o bloco abaixo diretamente no próximo agente para continuar de onde paramos:

```text
Você vai retomar a evolução do site institucional do Coletivo Inspira (inspira.dev.br) no repositório `d:\IA\Coletivo Inspira\inspira.dev.br`, a partir da branch `feat/memoria-viva-supabase`.

PASSO OBRIGATÓRIO INICIAL:
Antes de editar qualquer arquivo, leia integralmente:
1. `docs/HANDOFF-IMPLEMENTACAO.md` (mapa completo do que já foi feito, decisões do usuário, 8 achados de auditoria pendentes C-01 a C-08b, armadilhas e checklist).
2. `docs/SUPABASE-SETUP-PT.md` e `docs/PENDENCIAS-HISTORICAS.md`.
3. O brandbook em `https://brandbook.inspira.dev.br/` (e `d:\IA\Coletivo Inspira\brand-book\index.html`), que deve ser seguido à risca em cores, tipografia, grafismos e tom de voz.

O QUE JÁ ESTÁ PRONTO:
- Fase 1 (manifesto, exposição /historia/ em 7 capítulos com linha do tempo fixa HistoryTimeline, /arquivo-vivo/, /projetos/ + 23 fichas /projetos/[slug]/, /cultura/, /tecnologia/, /social/, /solucoes/) concluída e verificada.
- Base da Fase 2 (migrações SQL + RLS + seed em `supabase/migrations/`, Auth link mágico + Google em `/entrar/`, Portal de Membros em `/membro/`, Painel Admin em `/admin/`, leitura ao vivo com fallback estático, sanitizador de mídia EXIF e documentação em português) implementada e passando no build/testes atuais, porém com 8 achados de auditoria abertos (C-01 a C-08b) identificados antes da pausa.

SUA MISSÃO AGORA (EM PORTUGUÊS):
1. Inspecione diretamente os arquivos citados na Seção 5 de `docs/HANDOFF-IMPLEMENTACAO.md` e execute na ordem a checklist completa dos itens 1 a 6 (corrigir C-01 WebP DoS, C-02 termos sensíveis, C-05 MIME/JPEG malformado, C-08b PNG case-insensitive, C-08a constraint SQL, C-03 sanitização de externalHref, C-04 integração de archive_initiative_links ao vivo, C-07 ordenação transitiva e C-06 resiliência contra mídia inválida), escrevendo testes de regressão para cada correção.
2. Respeite estritamente todas as decisões do usuário (Seção 3) e armadilhas (Seção 8): nunca usar `service_role` no front, manter `output: "export"` (sem Server Actions/Route Handlers/middleware), preservar fallback estático sem credenciais, manter pendências históricas sem inventar dados e NÃO alterar `CNAME` nem publicar na `main`.
3. Ao final, rode e comprove saída 0 em:
   - `npm run typecheck`
   - `npm test`
   - `$env:UV_THREADPOOL_SIZE = "1"; npm run build`
   - `node scripts/verify-preview.mjs`
4. Atualize `docs/HANDOFF-IMPLEMENTACAO.md` marcando os itens concluídos, faça commit na branch `feat/memoria-viva-supabase` (sem push na `main`) e entregue a prévia revisável no Pull Request, indicando claramente o que depende apenas das ações manuais do usuário no painel do Supabase (Seção 6).
```
