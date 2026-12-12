# Coletivo Inspira — inspira.dev.br

Portal web e landing page do **Coletivo Inspira** (`inspira.dev.br`): Social, Tecnologia (LINO/B2B) e Cultura.

## Stack

- Next.js (App Router) com `output: "export"` (SSG estático)
- React 19 + TypeScript
- CSS Modules + tokens do [brand-book](https://github.com/coletivo-inspira/brand-book)
- Supabase (`@supabase/supabase-js`: Auth PKCE, Postgres + RLS, Storage `arquivo-vivo`, leitura ao vivo client-side com fallback estático automático)
- Vitest + Testing Library
- Deploy: GitHub Pages via Actions

## Desenvolvimento

```bash
npm ci
npm run dev
```

Outros comandos:

- `npm run typecheck` — validação TypeScript
- `npm test` — testes automatizados (Vitest, offline/mock sem credenciais)
- `npm run build` — gera exportação estática em `out/`
- `node scripts/verify-preview.mjs` — auditoria de privacidade/EXIF, links, CNAME e verificação em Chromium headless sobre `out/`

## Integração Supabase, Portal de Membros e Painel Admin

O portal suporta autenticação (Link Mágico por e-mail e Google OAuth via PKCE), leitura ao vivo client-side (`src/lib/catalogLive.ts` + `CatalogProvider`) e persistência no Supabase com **fallback automático para os dados estáticos** (`src/data/`) quando `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` não estão configuradas ou em falha de rede.

- **Guia passo a passo em português:** [`docs/SUPABASE-SETUP-PT.md`](./docs/SUPABASE-SETUP-PT.md) (criação do projeto, `.env.local`, aplicação das 3 migrações em `supabase/migrations/`, Redirect URLs, Google OAuth, promoção do primeiro administrador e operação).
- **Segurança:** nunca coloque `service_role` no código cliente nem em variáveis `NEXT_PUBLIC_*`. Copie `.env.example` para `.env.local`.
- **Fluxo de aprovação e privacidade:** envios no Portal de Membros (`/membro/`) entram como `Pendente`; somente iniciativas aprovadas pelo Admin (`/admin/`) se tornam públicas, enquanto inscrições em projetos sociais e manifestações de interesse permanecem estritamente privadas ao próprio membro e administradores via RLS.
- **Curadoria do Arquivo Vivo e EXIF:** uploads no bucket `arquivo-vivo` (JPEG, PNG, WebP e PDF) exigem autorização de uso, procedência e grau de confirmação antes da publicação, removem metadados EXIF automaticamente (`src/lib/mediaSanitizer.ts`) e bloqueiam planilhas de convidados, dados financeiros, dados clínicos e formulários preenchidos.

## Conteúdo editável

| Arquivo | Uso |
|---|---|
| `src/data/hub.ts` | Pilares, projetos/vitrine, ofertas de `/solucoes` |
| `src/data/events.ts` | Agenda cultural |
| `src/data/impact.ts` | Métricas de impacto (fallback) |
| `src/data/navigation.ts` | Links do header |

Métricas remotas (opcional): defina `NEXT_PUBLIC_IMPACT_URL` apontando para JSON. Em falha, o site usa `src/data/impact.ts`.

## Rotas

- `/` — Home (Hero, impacto, pilares, vitrine, agenda)
- `/manifesto/` — Manifesto institucional
- `/historia/` — Exposição histórica em 7 capítulos com linha do tempo fixa
- `/arquivo-vivo/` — Acervo documental e visual filtrável com lightbox sequencial
- `/projetos/` — Diretório completo das iniciativas do ecossistema
- `/projetos/[slug]/` e `/projetos/ver/?slug=...` — Fichas estáticas e fichas dinâmicas para novas iniciativas aprovadas via Supabase
- `/cultura/`, `/tecnologia/` e `/social/` — Frentes temáticas por pilar
- `/solucoes/` — Vitrine de soluções gratuitas e serviços comerciais (destino do selo de rodapé)
- `/entrar/` — Login por Link Mágico (e-mail) e Google OAuth (PKCE), com aviso em modo fallback estático
- `/membro/` — Portal de Membros (cadastro de iniciativas, inscrição em projetos sociais, manifestação de interesse e acompanhamento de pedidos pendentes)
- `/admin/` — Painel Administrativo (capítulos, iniciativas, Arquivo Vivo & Storage, vínculos, aprovações e papéis)

## Ambientes

O portal vive neste repositório. Desenvolvimento, homologação e produção são branches da mesma base de código:

| Branch | Papel |
|---|---|
| `develop` | Integração do que está em desenvolvimento. Push roda typecheck, teste e build. |
| `homolog` | Linha estável para validar antes de ir ao ar. Push roda typecheck, teste e build. |
| `main` | Produção. Push roda a mesma validação e publica `https://inspira.dev.br/`. |

Trabalho novo nasce numa branch de feature, entra por pull request em `develop`, sobe para `homolog` e só então para `main`.

O GitHub Pages publica um site por repositório. `develop` e `homolog` não geram um segundo endereço. A publicação continua só na `main`.

Proteção recomendada em **Settings → Rules → Rulesets** (ou **Branches**), para `main` e `homolog`:

1. Exigir pull request antes de integrar
2. Bloquear push direto

## Deploy (GitHub Pages)

O workflow `.github/workflows/deploy-pages.yml` reage a push em `develop`, `homolog` e `main`:

1. `npm ci` → typecheck → test → build
2. Publica `out/` no GitHub Pages apenas quando o push é na `main`

Um push em `develop` ou `homolog` não cancela um deploy de produção que já esteja em andamento.

O domínio público é `https://inspira.dev.br/`. O GitHub Pages serve esse host na raiz, então o build **não** usa `basePath`. Um prefixo `/inspira.dev.br` faria o navegador pedir CSS, JS e imagens em `https://inspira.dev.br/inspira.dev.br/...` e receber 404.

`public/CNAME` entra no artefato e mantém o domínio customizado. O `github.io` do repositório redireciona para esse domínio.

Configuração manual no repositório:

1. **Settings → Pages → Source:** GitHub Actions
2. **Custom domain:** `inspira.dev.br`, com DNS apontando para o GitHub Pages

### Cutover a partir de `coletivo-inspira/.github`

O portal histórico vivia no repositório org `.github` com o mesmo CNAME. Após o primeiro deploy verde neste repo:

1. Confirmar Pages + DNS apontando para **este** repositório
2. Desativar o workflow de Pages em `.github` (manter só profile/templates)
3. Evitar dois hosts competindo por `inspira.dev.br`

## Issue

Implementação alinhada a [INSP-001](https://github.com/coletivo-inspira/inspira.dev.br/issues/1).
