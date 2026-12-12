# Guia de Configuração do Supabase (`inspira.dev.br`)

Este guia descreve, passo a passo em português, como conectar o portal do **Coletivo Inspira** (`inspira.dev.br`) a um projeto no **Supabase** com autenticação (Link Mágico por e-mail e Google OAuth), banco Postgres com Row-Level Security (RLS), armazenamento de mídia no Storage (`arquivo-vivo`), Portal de Membros (`/membro/`) e Painel Administrativo (`/admin/`).

> **Importante:** o site continua funcionando normalmente em **modo de prévia estática (fallback)** quando as variáveis do Supabase não estão configuradas ou quando o serviço está indisponível. Nenhuma chave secreta é necessária para rodar testes offline, gerar o build estático (`npm run build`) ou navegar na prévia local.

---

## Situação real (12/12/2026)

O projeto já foi criado e as migrações aplicadas. Consulte [SUPABASE-PROVISIONAMENTO.md](SUPABASE-PROVISIONAMENTO.md) antes de executar qualquer migração novamente. O CI utiliza uma chave publishable pública (compatível com a variável NEXT_PUBLIC_SUPABASE_ANON_KEY), e o build local continua em fallback sem variáveis. O login real e a configuração de OAuth continuam pendentes.

## Passo 1 — Criar o projeto no Supabase e obter URL + `anon` key

1. Acesse [https://supabase.com/dashboard](https://supabase.com/dashboard) e faça login na sua conta.
2. Clique em **New project**, escolha a organização do coletivo, defina o nome do projeto (por exemplo, `coletivo-inspira`), uma senha forte para o banco Postgres e a região mais próxima (ex.: `South America (São Paulo)`).
3. Após a criação, abra **Project Settings → Data API** (ou **API**) e copie apenas dois valores públicos:
   - **Project URL** (`https://<seu-project-ref>.supabase.co`) → será usada em `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** (chave pública cliente) → será usada em `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Regra crítica de segurança (nunca expor `service_role`)

- **NUNCA** coloque a chave `service_role` (ou qualquer chave secreta de servidor) no código front-end (`src/`), em arquivos `.env.local` com prefixo `NEXT_PUBLIC_*`, em scripts de cliente ou no workflow de build estático.
- Todo o controle de acesso do portal depende exclusivamente da `anon key` combinada com **Row-Level Security (RLS)** no Postgres e sessão autenticada do usuário via **Supabase Auth**.

---

## Passo 2 — Configurar `.env.local` e variáveis de build/CI

Na raiz do repositório (`inspira.dev.br/`), copie o arquivo modelo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

No Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Preencha apenas as variáveis necessárias em `.env.local` (o arquivo já está ignorado pelo `.gitignore` e nunca deve ser commitado):

```env
# Supabase (público no navegador — NUNCA coloque service_role aqui)
NEXT_PUBLIC_SUPABASE_URL=https://<seu-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<sua-anon-public-key>

# Opcionais já existentes no portal
NEXT_PUBLIC_IMPACT_URL=
NEXT_PUBLIC_BASE_PATH=
```

### Variáveis em build / CI (GitHub Actions)

Como o site usa exportação estática do Next.js (`output: "export"`), as variáveis `NEXT_PUBLIC_*` são embutidas nos arquivos gerados em `out/` durante o `npm run build`.

- Se desejar habilitar o Supabase no deploy estático automatizado (por exemplo, em `.github/workflows/deploy-pages.yml`), configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` como **Repository Variables** (em **Settings → Secrets and variables → Actions → Variables**), nunca usando `service_role`.
- **Sem credenciais configuradas:** o build, os testes e todas as rotas funcionam automaticamente em **modo fallback estático** usando os dados versionados em `src/data/` (`chapters.ts`, `initiatives.ts` e `archive.ts`), sem erros no console nem quebras de hidratação.

---

## Passo 3 — Aplicar as 4 migrações versionadas em `supabase/migrations/`

As migrações SQL ficam versionadas em `supabase/migrations/` e devem ser aplicadas **exatamente nesta ordem**:

1. **`20261212120102_initial_schema.sql`**
   - Cria extensão `pgcrypto`, triggers de `updated_at`, criação automática de perfil (`on_auth_user_created`) e proteção contra auto-promoção de papel (`prevent_non_admin_role_change`).
   - Cria as 10 tabelas do sistema:
     - `public.profiles` (`role`: `'admin' | 'member'`);
     - `public.history_chapters` (capítulos da linha do tempo em `/historia/`);
     - `public.initiatives` (catálogo de iniciativas com `approval_status` e `is_public`);
     - `public.archive_items` (registros do Arquivo Vivo com guardrails curatoriais `archive_publish_guardrail` e `archive_allowed_mime`);
     - `public.chapter_initiatives`, `public.chapter_archive_items`, `public.initiative_relations`, `public.archive_initiative_links` (vínculos entre capítulos, acervo e iniciativas);
     - `public.initiative_submissions` (propostas de novas iniciativas enviadas por membros);
     - `public.member_registrations` (inscrições em projetos sociais e manifestações de interesse — estritamente privadas).
2. **`20261212120106_rls_and_storage.sql`**
   - Define `public.is_admin()` (`SECURITY DEFINER`) e ativa **Row-Level Security (RLS)** nas 10 tabelas.
   - Restringe leitura pública (`anon`) apenas a capítulos publicados, iniciativas aprovadas/públicas e itens do Arquivo Vivo publicados, autorizados e verificados contra conteúdo sensível.
   - Isola `initiative_submissions` e `member_registrations` para que cada membro veja apenas os próprios envios (`auth.uid() = user_id`), enquanto apenas administradores têm acesso global e permissão de aprovação/edição.
   - Cria a função RPC atômica `public.approve_initiative_submission(p_submission_id, p_admin_notes)` que publica a iniciativa aprovada e cria a prancha editorial correspondente no Arquivo Vivo.
   - Cria o bucket público `arquivo-vivo` no Supabase Storage (limite de 10 MB, aceitando apenas `image/jpeg`, `image/png`, `image/webp` e `application/pdf`), com leitura pública e escrita restrita a administradores.
3. **`20261212120110_seed_catalog.sql`**
   - Faz o seed idempotente (`ON CONFLICT ... DO UPDATE`) fiel ao conteúdo atual do repositório: **7 capítulos** de `/historia/`, **23 iniciativas**, **27 registros** do Arquivo Vivo e todos os vínculos entre eles.

4. **`20261212120234_harden_function_execute.sql`** — restringe a execução de funções de trigger e da RPC de aprovação, mantendo as permissões necessárias às políticas RLS.

**Projeto existente:** as quatro migrações já estão aplicadas e seus conteúdos e versões foram conferidos; não reaplicar o seed nem executar novamente pelo editor. Para projetos novos, usar a ordem abaixo.

### Opção A — Via Supabase CLI (`supabase db push`)

```bash
# 1. Autenticar no CLI e vincular o projeto remoto
npx supabase login
npx supabase link --project-ref <seu-project-ref>

# 2. Enviar as 4 migrações na ordem cronológica
npx supabase db push
```

### Opção B — Via SQL Editor no painel do Supabase

1. No painel do Supabase, acesse **SQL Editor → New query**.
2. Copie e execute o conteúdo integral de `supabase/migrations/20261212120102_initial_schema.sql`.
3. Em seguida, copie e execute `supabase/migrations/20261212120106_rls_and_storage.sql`.
4. Copie e execute `supabase/migrations/20261212120110_seed_catalog.sql`.
5. Por fim, execute `supabase/migrations/20261212120234_harden_function_execute.sql`.

---

## Passo 4 — Configurar Supabase Auth (PKCE, Redirect URLs e Google OAuth)

O portal usa `flowType: "pkce"` com `trailingSlash: true` e página dedicada de retorno em `/entrar/`.

### 4.1 URLs de redirecionamento no Supabase

No painel do Supabase, acesse **Authentication → URL Configuration**:

1. **Site URL:**
   - `https://inspira.dev.br/entrar/` (fixa em produção; não trocar para localhost ao testar).
2. **Redirect URLs** (adicione todas as URLs exatas abaixo, preservando a barra final `/` por causa de `trailingSlash: true`):
   - `http://localhost:3000/entrar/`
   - `http://127.0.0.1:3000/entrar/`
   - `https://inspira.dev.br/entrar/`
   - `http://localhost:4173/entrar/`
   - `http://127.0.0.1:4173/entrar/`
   - Não adicionar curingas nem portas aleatórias para autenticação.

### 4.2 Link Mágico por e-mail (PKCE)

1. Acesse **Authentication → Providers → Email**.
2. Mantenha **Enable Email provider** e cadastro de novos usuários ativados, com confirmação de e-mail.
3. Em **Authentication → Email Templates → Magic Link**, use o template em [`supabase/email-templates/magic-link.html`](../supabase/email-templates/magic-link.html), assunto **Seu link de acesso ao Coletivo Inspira**. Preserve `{{ .ConfirmationURL }}`; abra o link no mesmo navegador que o solicitou, pois o verificador PKCE fica nele.
4. Para novos membros, aplique também o template em [`supabase/email-templates/confirm-signup.html`](../supabase/email-templates/confirm-signup.html), assunto **Confirme seu acesso ao Coletivo Inspira**.
5. Verifique expiração e rate limits no Dashboard. O SMTP padrão hospedado é destinado a testes e tem restrições de destinatários; para inscrições públicas, configure um SMTP transacional com remetente institucional verificado (SPF/DKIM) e mantenha os segredos somente no painel. Não contratar serviço sem aprovação.

### 4.3 Provedor Google OAuth

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e selecione um projeto exclusivo do portal ou crie **Coletivo Inspira — Portal Institucional**. Não modificar VitrineInspira.
2. Em **Google Auth Platform → Branding/Audience/Data Access**, configure **Coletivo Inspira**, público externo, e-mail institucional autorizado, domínio `inspira.dev.br`, escopos mínimos `openid`, `email`, `profile`. Verifique exigências de domínio e publicação do Google; use somente páginas de privacidade e termos existentes e verificadas. Não inventar URLs.
3. Em **APIs & Services → Credentials → Create Credentials → OAuth client ID**, escolha **Web application**.
4. Em **Authorized JavaScript origins**, adicione:
   - `http://localhost:3000`
   - `http://127.0.0.1:3000`
   - `https://inspira.dev.br`
5. Em **Authorized redirect URIs**, adicione a URI exata do callback do Supabase:
   - `https://wbudnllduhjewlxhxdzj.supabase.co/auth/v1/callback` (portal atual)
6. Copie o **Client ID** e o **Client Secret** gerados no Google Cloud Console.
7. Volte ao painel do Supabase em **Authentication → Providers → Google**, ative o provedor, cole **Client ID** e **Client Secret** e clique em **Save**.

---

## Passo 5 — Promover o primeiro administrador via SQL Editor

Por segurança, toda conta nova criada via Link Mágico ou Google recebe automaticamente o papel `'member'` no trigger `on_auth_user_created`, e o trigger `prevent_non_admin_role_change` impede que qualquer usuário comum altere o próprio campo `role` pela API pública.

Para promover o primeiro administrador:

1. Faça login **ao menos uma vez** em `/entrar/` (via Link Mágico ou Google) para que o registro correspondente exista em `auth.users` e `public.profiles`.
2. Abra **SQL Editor** no painel do Supabase (no SQL Editor, `auth.uid()` é `NULL`, por isso o trigger `prevent_non_admin_role_change` permite a alteração inicial com segurança) e execute:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'seu-email@exemplo.com';
```

3. Confira se a atualização foi aplicada:

```sql
SELECT id, email, full_name, role, created_at
FROM public.profiles
WHERE email = 'seu-email@exemplo.com';
```

4. Recarregue `/entrar/`, `/membro/` ou `/admin/`. A partir desse momento, o primeiro administrador também poderá promover ou rebaixar outros membros diretamente na aba **Usuários & Papéis** em `/admin/`.

---

## Passo 6 — Fluxo operacional no portal, Storage e prévia local

### 6.1 Portal de Membros (`/membro/`)

- Pessoas autenticadas com papel **Membro** (ou **Admin**) acessam três formulários:
  1. **Cadastrar iniciativa** (`public.initiative_submissions`) — entra sempre com status `pending` (`Pendente`).
  2. **Inscrever-se em projeto social** (`public.member_registrations`, `submission_type = 'project_registration'`) — entra com status `pending`.
  3. **Manifestar interesse em frente** (`public.member_registrations`, `submission_type = 'front_interest'`) — entra com status `pending`.
- **Privacidade garantida por RLS:**
  - Dados pessoais de inscrições e manifestações de interesse (`full_name`, `contact_email`, `contact_phone`, `availability`, `motivation`) ficam visíveis **apenas para o próprio membro e para administradores**, mesmo após aprovação.
  - Somente **novas iniciativas aprovadas** se tornam públicas no catálogo do site.

### 6.2 Painel Administrativo (`/admin/`)

Protegido na interface e pelas políticas de RLS no Postgres (`is_admin()`):

- **Capítulos (`/historia/`):** edição de título, período, marca na timeline, resumo, narrativa, nível epistêmico, nota documental e status de publicação. A linha do tempo fixa e as âncoras `#capitulo-01`..`#capitulo-07` refletem as mudanças imediatamente na leitura ao vivo.
- **Iniciativas:** criar, editar, publicar/ocultar e gerenciar destaques na home (`featured_on_home`). Iniciativas criadas dinamicamente após o build estático são exibidas imediatamente via leitura ao vivo e abrem em `/projetos/ver/?slug=<slug>`.
- **Arquivo Vivo & Storage (`arquivo-vivo`):**
  - Upload aceita apenas **JPEG, PNG, WebP e PDF** (até 10 MB), com validação de *magic bytes*.
  - Imagens públicas passam por **remoção automática de metadados EXIF e chunks textuais** (`src/lib/mediaSanitizer.ts`) antes de subir ao bucket público.
  - É obrigatório confirmar **autorização de uso**, **nota de autorização**, **procedência**, **grau de confirmação histórica** (`confirmado`, `parcial` ou `em-apuracao`) e **declaração anti-dados sensíveis** antes da publicação (reforçado no banco pela constraint `archive_publish_guardrail`).
  - **Bloqueio de arquivos sensíveis:** planilhas de convidados (`.xlsx`, `.xls`, `.csv`, `.ods`), documentos editáveis (`.docx`, `.doc`), e-mails (`.eml`), dados financeiros, dados clínicos e formulários preenchidos são bloqueados no cliente e pela constraint `archive_allowed_mime`.
- **Vínculos:** gerenciamento das relações `capítulo ↔ acervo ↔ iniciativas` (`chapter_initiatives`, `chapter_archive_items`, `initiative_relations`, `archive_initiative_links`).
- **Aprovações:** revisão de iniciativas propostas (via RPC atômica `approve_initiative_submission`, publicando no catálogo ao vivo imediatamente) e de inscrições/interesses privados.
- **Usuários & Papéis:** listagem de perfis e alteração de papel entre `member` e `admin`.

### 6.3 Modo fallback estático e prévia local

Sempre que validar o projeto localmente (sem alterar `CNAME` nem publicar em produção):

```powershell
npm run typecheck
npm test
npm run build
node scripts/verify-preview.mjs
```

- `npm run build` gera a exportação estática em `out/` (sem credenciais Supabase, tudo funciona em modo fallback estático).
- `node scripts/verify-preview.mjs` sobe um servidor local temporário para `out/` e verifica auditoria de privacidade/EXIF, integridade de `CNAME`, HTTP 200 em todas as rotas (incluindo `/entrar/`, `/membro/`, `/admin/` e `/projetos/ver/`), layout desktop/mobile sem overflow, teclado (`Tab`), `prefers-reduced-motion` e rigor histórico.
