-- Migração 1: Esquema inicial do Coletivo Inspira (inspira.dev.br)
-- Tabelas de perfis, história, iniciativas, Arquivo Vivo, vínculos, submissões e inscrições privadas.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Função auxiliar de timestamp para colunas updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Perfis de usuários (sincronizados com auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  avatar_url text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Definição inicial de is_admin() (reafirmada em 202612120002_rls_and_storage.sql)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url',
    'member'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = coalesce(EXCLUDED.email, public.profiles.email),
    full_name = coalesce(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = coalesce(EXCLUDED.avatar_url, public.profiles.avatar_url);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar o papel de um usuário.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_non_admin_role_change ON public.profiles;
CREATE TRIGGER prevent_non_admin_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_non_admin_role_change();

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Capítulos da linha do tempo (/historia/)
CREATE TABLE IF NOT EXISTS public.history_chapters (
  number smallint PRIMARY KEY CHECK (number >= 1),
  code text NOT NULL,
  anchor_id text NOT NULL UNIQUE,
  title text NOT NULL,
  period_label text NOT NULL,
  timeline_mark text NOT NULL,
  summary text NOT NULL,
  narrative jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(narrative) = 'array'),
  epistemic text NOT NULL CHECK (epistemic IN ('fato-comprovado', 'memoria-relatada', 'hipotese-historica')),
  epistemic_note text,
  published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_history_chapters_updated_at ON public.history_chapters;
CREATE TRIGGER set_history_chapters_updated_at
  BEFORE UPDATE ON public.history_chapters
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Iniciativas do ecossistema
CREATE TABLE IF NOT EXISTS public.initiatives (
  slug text PRIMARY KEY,
  title text NOT NULL,
  eyebrow text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('projeto', 'produto', 'evento', 'iniciativa-historica', 'servico-comercial')),
  pillar text NOT NULL CHECK (pillar IN ('Tecnologia', 'Cultura', 'Saude', 'Diversidade')),
  showcase text CHECK (showcase IN ('Festas', 'Arte', 'Saude', 'Portfolios')),
  territory text NOT NULL CHECK (territory IN ('Bonito-MS', 'Belo Horizonte-MG', 'Bonito-MS e Belo Horizonte-MG', 'Digital', 'Rede Inspira')),
  year_label text NOT NULL,
  status text NOT NULL CHECK (status IN ('Ativo', 'Em desenvolvimento', 'Concluído', 'Sazonal', 'Histórico', 'A confirmar')),
  epistemic text NOT NULL CHECK (epistemic IN ('fato-comprovado', 'memoria-relatada', 'hipotese-historica')),
  epistemic_note text,
  featured_on_home boolean NOT NULL DEFAULT false,
  home_order smallint,
  external_href text,
  stack text,
  summary text NOT NULL,
  cover_media_id text,
  sections jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(sections) = 'object'),
  approval_status text NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  is_public boolean NOT NULL DEFAULT true,
  submitted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  display_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS initiatives_public_idx
  ON public.initiatives (approval_status, is_public, display_order);

DROP TRIGGER IF EXISTS set_initiatives_updated_at ON public.initiatives;
CREATE TRIGGER set_initiatives_updated_at
  BEFORE UPDATE ON public.initiatives
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Registros do Arquivo Vivo (com guardrails curatoriais R4)
CREATE TABLE IF NOT EXISTS public.archive_items (
  id text PRIMARY KEY,
  title text NOT NULL,
  project_slug text NOT NULL REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE RESTRICT,
  event_group_id text NOT NULL,
  event_group_label text NOT NULL,
  year integer,
  year_display text NOT NULL,
  territory text NOT NULL CHECK (territory IN ('Bonito-MS', 'Belo Horizonte-MG', 'Bonito-MS e Belo Horizonte-MG', 'Digital', 'Rede Inspira')),
  category text NOT NULL CHECK (category IN (
    'Festa e celebração',
    'Oficina e bastidores',
    'Documento e memória',
    'Encontro e cuidado',
    'Tecnologia e código',
    'Território e natureza'
  )),
  caption text NOT NULL,
  context_note text,
  epistemic text NOT NULL CHECK (epistemic IN ('fato-comprovado', 'memoria-relatada', 'hipotese-historica')),
  historical_record boolean NOT NULL DEFAULT false,
  chapter_number smallint REFERENCES public.history_chapters(number) ON UPDATE CASCADE ON DELETE SET NULL,
  aspect_hint text NOT NULL CHECK (aspect_hint IN ('portrait', 'landscape', 'square', 'wide')),
  media jsonb NOT NULL CHECK (jsonb_typeof(media) = 'object'),
  usage_authorized boolean NOT NULL DEFAULT false,
  authorization_note text,
  provenance text,
  confirmation_degree text NOT NULL DEFAULT 'em-apuracao' CHECK (confirmation_degree IN ('confirmado', 'parcial', 'em-apuracao')),
  exif_stripped boolean NOT NULL DEFAULT false,
  sensitive_content_checked boolean NOT NULL DEFAULT false,
  storage_bucket text,
  storage_path text,
  file_mime_type text,
  is_published boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT archive_allowed_mime CHECK (
    file_mime_type IS NULL
    OR file_mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  ),
  CONSTRAINT archive_publish_guardrail CHECK (
    NOT is_published OR (
      usage_authorized = true
      AND sensitive_content_checked = true
      AND confirmation_degree IN ('confirmado', 'parcial', 'em-apuracao')
      AND length(trim(coalesce(authorization_note, ''))) >= 3
      AND length(trim(coalesce(provenance, ''))) >= 3
      AND (
        (
          coalesce(file_mime_type, '') NOT LIKE 'image/%'
          AND coalesce(media->>'mediaType', '') <> 'image'
          AND (
            coalesce(media->>'type', '') <> 'local'
            OR coalesce(media->>'mediaType', '') = 'document'
          )
        )
        OR exif_stripped = true
      )
    )
  )
);

CREATE INDEX IF NOT EXISTS archive_items_project_slug_idx
  ON public.archive_items (project_slug, display_order);

CREATE INDEX IF NOT EXISTS archive_items_chapter_idx
  ON public.archive_items (chapter_number);

DROP TRIGGER IF EXISTS set_archive_items_updated_at ON public.archive_items;
CREATE TRIGGER set_archive_items_updated_at
  BEFORE UPDATE ON public.archive_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Tabelas de vínculos (capítulo <-> acervo <-> iniciativas)
CREATE TABLE IF NOT EXISTS public.chapter_initiatives (
  chapter_number smallint NOT NULL REFERENCES public.history_chapters(number) ON UPDATE CASCADE ON DELETE CASCADE,
  initiative_slug text NOT NULL REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (chapter_number, initiative_slug)
);

CREATE TABLE IF NOT EXISTS public.chapter_archive_items (
  chapter_number smallint NOT NULL REFERENCES public.history_chapters(number) ON UPDATE CASCADE ON DELETE CASCADE,
  archive_id text NOT NULL REFERENCES public.archive_items(id) ON UPDATE CASCADE ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (chapter_number, archive_id)
);

CREATE TABLE IF NOT EXISTS public.initiative_relations (
  source_slug text NOT NULL REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  related_slug text NOT NULL REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (source_slug, related_slug),
  CHECK (source_slug <> related_slug)
);

CREATE TABLE IF NOT EXISTS public.archive_initiative_links (
  archive_id text NOT NULL REFERENCES public.archive_items(id) ON UPDATE CASCADE ON DELETE CASCADE,
  initiative_slug text NOT NULL REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (archive_id, initiative_slug)
);

-- 6. Submissões de novas iniciativas por membros (R2)
CREATE TABLE IF NOT EXISTS public.initiative_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  proposed_slug text NOT NULL,
  title text NOT NULL,
  eyebrow text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('projeto', 'produto', 'evento', 'iniciativa-historica', 'servico-comercial')),
  pillar text NOT NULL CHECK (pillar IN ('Tecnologia', 'Cultura', 'Saude', 'Diversidade')),
  territory text NOT NULL CHECK (territory IN ('Bonito-MS', 'Belo Horizonte-MG', 'Bonito-MS e Belo Horizonte-MG', 'Digital', 'Rede Inspira')),
  year_label text NOT NULL,
  proposed_status text NOT NULL DEFAULT 'Em desenvolvimento' CHECK (proposed_status IN ('Ativo', 'Em desenvolvimento', 'Concluído', 'Sazonal', 'Histórico', 'A confirmar')),
  external_href text,
  stack text,
  summary text NOT NULL,
  sections jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(sections) = 'object'),
  epistemic text NOT NULL DEFAULT 'memoria-relatada' CHECK (epistemic IN ('fato-comprovado', 'memoria-relatada', 'hipotese-historica')),
  epistemic_note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  approved_initiative_slug text REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS initiative_submissions_user_idx
  ON public.initiative_submissions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS initiative_submissions_status_idx
  ON public.initiative_submissions (status, created_at DESC);

DROP TRIGGER IF EXISTS set_initiative_submissions_updated_at ON public.initiative_submissions;
CREATE TRIGGER set_initiative_submissions_updated_at
  BEFORE UPDATE ON public.initiative_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 7. Inscrições em projetos sociais e manifestações de interesse (estritamente privadas — R2)
CREATE TABLE IF NOT EXISTS public.member_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  submission_type text NOT NULL CHECK (submission_type IN ('project_registration', 'front_interest')),
  target_initiative_slug text REFERENCES public.initiatives(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  target_pillar text CHECK (target_pillar IN ('Tecnologia', 'Cultura', 'Saude', 'Diversidade')),
  full_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text,
  territory text,
  motivation text NOT NULL,
  availability text,
  privacy_consent boolean NOT NULL DEFAULT true CHECK (privacy_consent = true),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS member_registrations_user_idx
  ON public.member_registrations (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS member_registrations_status_idx
  ON public.member_registrations (status, created_at DESC);

DROP TRIGGER IF EXISTS set_member_registrations_updated_at ON public.member_registrations;
CREATE TRIGGER set_member_registrations_updated_at
  BEFORE UPDATE ON public.member_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
