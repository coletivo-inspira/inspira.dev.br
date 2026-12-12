-- Migração 2: Políticas de RLS, RPC atômica de aprovação e bucket do Arquivo Vivo (Storage)

-- 1. Função auxiliar de verificação de administrador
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

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 2. Habilitar Row Level Security (RLS) em todas as 10 tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.history_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_archive_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_initiative_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_registrations ENABLE ROW LEVEL SECURITY;

-- Permissões de API (Data API) alinhadas ao princípio do menor privilégio
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.history_chapters TO anon, authenticated;
GRANT SELECT ON public.initiatives TO anon, authenticated;
GRANT SELECT ON public.archive_items TO anon, authenticated;
GRANT SELECT ON public.chapter_initiatives TO anon, authenticated;
GRANT SELECT ON public.chapter_archive_items TO anon, authenticated;
GRANT SELECT ON public.initiative_relations TO anon, authenticated;
GRANT SELECT ON public.archive_initiative_links TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.history_chapters TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.initiatives TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.archive_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.chapter_initiatives TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.chapter_archive_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.initiative_relations TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.archive_initiative_links TO authenticated;

REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.initiative_submissions FROM anon;
REVOKE ALL ON public.member_registrations FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.initiative_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_registrations TO authenticated;

-- 3. Políticas RLS: public.profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own_member" ON public.profiles;
CREATE POLICY "profiles_insert_own_member"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id AND role = 'member');

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_admin())
  WITH CHECK (
    (
      (SELECT auth.uid()) = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "profiles_delete_admin_only" ON public.profiles;
CREATE POLICY "profiles_delete_admin_only"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 4. Políticas RLS: public.history_chapters
DROP POLICY IF EXISTS "history_chapters_select_public_or_admin" ON public.history_chapters;
CREATE POLICY "history_chapters_select_public_or_admin"
  ON public.history_chapters
  FOR SELECT
  TO anon, authenticated
  USING (published = true OR public.is_admin());

DROP POLICY IF EXISTS "history_chapters_insert_admin" ON public.history_chapters;
CREATE POLICY "history_chapters_insert_admin"
  ON public.history_chapters
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "history_chapters_update_admin" ON public.history_chapters;
CREATE POLICY "history_chapters_update_admin"
  ON public.history_chapters
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "history_chapters_delete_admin" ON public.history_chapters;
CREATE POLICY "history_chapters_delete_admin"
  ON public.history_chapters
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5. Políticas RLS: public.initiatives
DROP POLICY IF EXISTS "initiatives_select_public_or_admin" ON public.initiatives;
CREATE POLICY "initiatives_select_public_or_admin"
  ON public.initiatives
  FOR SELECT
  TO anon, authenticated
  USING ((approval_status = 'approved' AND is_public = true) OR public.is_admin());

DROP POLICY IF EXISTS "initiatives_insert_admin" ON public.initiatives;
CREATE POLICY "initiatives_insert_admin"
  ON public.initiatives
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "initiatives_update_admin" ON public.initiatives;
CREATE POLICY "initiatives_update_admin"
  ON public.initiatives
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "initiatives_delete_admin" ON public.initiatives;
CREATE POLICY "initiatives_delete_admin"
  ON public.initiatives
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 6. Políticas RLS: public.archive_items
DROP POLICY IF EXISTS "archive_items_select_public_or_admin" ON public.archive_items;
CREATE POLICY "archive_items_select_public_or_admin"
  ON public.archive_items
  FOR SELECT
  TO anon, authenticated
  USING (
    (is_published = true AND usage_authorized = true AND sensitive_content_checked = true)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "archive_items_insert_admin" ON public.archive_items;
CREATE POLICY "archive_items_insert_admin"
  ON public.archive_items
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "archive_items_update_admin" ON public.archive_items;
CREATE POLICY "archive_items_update_admin"
  ON public.archive_items
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "archive_items_delete_admin" ON public.archive_items;
CREATE POLICY "archive_items_delete_admin"
  ON public.archive_items
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 7. Políticas RLS: tabelas de vínculos
DROP POLICY IF EXISTS "chapter_initiatives_select_public_or_admin" ON public.chapter_initiatives;
CREATE POLICY "chapter_initiatives_select_public_or_admin"
  ON public.chapter_initiatives
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      EXISTS (
        SELECT 1 FROM public.history_chapters hc
        WHERE hc.number = chapter_number AND hc.published = true
      )
      AND EXISTS (
        SELECT 1 FROM public.initiatives i
        WHERE i.slug = initiative_slug AND i.approval_status = 'approved' AND i.is_public = true
      )
    )
  );

DROP POLICY IF EXISTS "chapter_initiatives_insert_admin" ON public.chapter_initiatives;
CREATE POLICY "chapter_initiatives_insert_admin"
  ON public.chapter_initiatives
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "chapter_initiatives_update_admin" ON public.chapter_initiatives;
CREATE POLICY "chapter_initiatives_update_admin"
  ON public.chapter_initiatives
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "chapter_initiatives_delete_admin" ON public.chapter_initiatives;
CREATE POLICY "chapter_initiatives_delete_admin"
  ON public.chapter_initiatives
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "chapter_archive_items_select_public_or_admin" ON public.chapter_archive_items;
CREATE POLICY "chapter_archive_items_select_public_or_admin"
  ON public.chapter_archive_items
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      EXISTS (
        SELECT 1 FROM public.history_chapters hc
        WHERE hc.number = chapter_number AND hc.published = true
      )
      AND EXISTS (
        SELECT 1 FROM public.archive_items ai
        WHERE ai.id = archive_id
          AND ai.is_published = true
          AND ai.usage_authorized = true
          AND ai.sensitive_content_checked = true
      )
    )
  );

DROP POLICY IF EXISTS "chapter_archive_items_insert_admin" ON public.chapter_archive_items;
CREATE POLICY "chapter_archive_items_insert_admin"
  ON public.chapter_archive_items
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "chapter_archive_items_update_admin" ON public.chapter_archive_items;
CREATE POLICY "chapter_archive_items_update_admin"
  ON public.chapter_archive_items
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "chapter_archive_items_delete_admin" ON public.chapter_archive_items;
CREATE POLICY "chapter_archive_items_delete_admin"
  ON public.chapter_archive_items
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "initiative_relations_select_public_or_admin" ON public.initiative_relations;
CREATE POLICY "initiative_relations_select_public_or_admin"
  ON public.initiative_relations
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      EXISTS (
        SELECT 1 FROM public.initiatives s
        WHERE s.slug = source_slug AND s.approval_status = 'approved' AND s.is_public = true
      )
      AND EXISTS (
        SELECT 1 FROM public.initiatives r
        WHERE r.slug = related_slug AND r.approval_status = 'approved' AND r.is_public = true
      )
    )
  );

DROP POLICY IF EXISTS "initiative_relations_insert_admin" ON public.initiative_relations;
CREATE POLICY "initiative_relations_insert_admin"
  ON public.initiative_relations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "initiative_relations_update_admin" ON public.initiative_relations;
CREATE POLICY "initiative_relations_update_admin"
  ON public.initiative_relations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "initiative_relations_delete_admin" ON public.initiative_relations;
CREATE POLICY "initiative_relations_delete_admin"
  ON public.initiative_relations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "archive_initiative_links_select_public_or_admin" ON public.archive_initiative_links;
CREATE POLICY "archive_initiative_links_select_public_or_admin"
  ON public.archive_initiative_links
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      EXISTS (
        SELECT 1 FROM public.archive_items ai
        WHERE ai.id = archive_id
          AND ai.is_published = true
          AND ai.usage_authorized = true
          AND ai.sensitive_content_checked = true
      )
      AND EXISTS (
        SELECT 1 FROM public.initiatives i
        WHERE i.slug = initiative_slug AND i.approval_status = 'approved' AND i.is_public = true
      )
    )
  );

DROP POLICY IF EXISTS "archive_initiative_links_insert_admin" ON public.archive_initiative_links;
CREATE POLICY "archive_initiative_links_insert_admin"
  ON public.archive_initiative_links
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "archive_initiative_links_update_admin" ON public.archive_initiative_links;
CREATE POLICY "archive_initiative_links_update_admin"
  ON public.archive_initiative_links
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "archive_initiative_links_delete_admin" ON public.archive_initiative_links;
CREATE POLICY "archive_initiative_links_delete_admin"
  ON public.archive_initiative_links
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. Políticas RLS: public.initiative_submissions
DROP POLICY IF EXISTS "initiative_submissions_select_own_or_admin" ON public.initiative_submissions;
CREATE POLICY "initiative_submissions_select_own_or_admin"
  ON public.initiative_submissions
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "initiative_submissions_insert_own_pending" ON public.initiative_submissions;
CREATE POLICY "initiative_submissions_insert_own_pending"
  ON public.initiative_submissions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (SELECT auth.uid()) = user_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND approved_initiative_slug IS NULL
  );

DROP POLICY IF EXISTS "initiative_submissions_update_admin" ON public.initiative_submissions;
CREATE POLICY "initiative_submissions_update_admin"
  ON public.initiative_submissions
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "initiative_submissions_delete_admin" ON public.initiative_submissions;
CREATE POLICY "initiative_submissions_delete_admin"
  ON public.initiative_submissions
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 9. Políticas RLS: public.member_registrations (estritamente privada — nunca pública)
DROP POLICY IF EXISTS "member_registrations_select_own_or_admin" ON public.member_registrations;
CREATE POLICY "member_registrations_select_own_or_admin"
  ON public.member_registrations
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "member_registrations_insert_own_pending" ON public.member_registrations;
CREATE POLICY "member_registrations_insert_own_pending"
  ON public.member_registrations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (SELECT auth.uid()) = user_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "member_registrations_update_admin" ON public.member_registrations;
CREATE POLICY "member_registrations_update_admin"
  ON public.member_registrations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "member_registrations_delete_admin" ON public.member_registrations;
CREATE POLICY "member_registrations_delete_admin"
  ON public.member_registrations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 10. RPC de aprovação atômica de submissão de iniciativa
CREATE OR REPLACE FUNCTION public.approve_initiative_submission(
  p_submission_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.initiative_submissions%ROWTYPE;
  v_base_slug text;
  v_final_slug text;
  v_slug_suffix integer := 1;
  v_cover_base text;
  v_cover_id text;
  v_cover_suffix integer := 1;
  v_year_match text[];
  v_year integer;
  v_showcase text;
  v_category text;
  v_motif text;
  v_palette text;
  v_confirmation text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores';
  END IF;

  SELECT *
    INTO v_sub
  FROM public.initiative_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submissão não encontrada: %', p_submission_id;
  END IF;

  IF v_sub.status = 'approved' AND v_sub.approved_initiative_slug IS NOT NULL THEN
    RETURN v_sub.approved_initiative_slug;
  END IF;

  IF v_sub.status <> 'pending' THEN
    RAISE EXCEPTION 'Submissão já revisada com status: %', v_sub.status;
  END IF;

  -- Gera slug único
  v_base_slug := trim(both '-' from regexp_replace(lower(coalesce(v_sub.proposed_slug, '')), '[^a-z0-9-]+', '-', 'g'));
  IF v_base_slug = '' THEN
    v_base_slug := trim(both '-' from regexp_replace(lower(coalesce(v_sub.title, '')), '[^a-z0-9-]+', '-', 'g'));
  END IF;
  IF v_base_slug = '' THEN
    v_base_slug := 'iniciativa';
  END IF;

  v_final_slug := v_base_slug;
  WHILE EXISTS (SELECT 1 FROM public.initiatives WHERE slug = v_final_slug) LOOP
    v_slug_suffix := v_slug_suffix + 1;
    v_final_slug := v_base_slug || '-' || v_slug_suffix;
  END LOOP;

  -- Gera cover_media_id único
  v_cover_base := 'arq-' || v_final_slug || '-capa';
  v_cover_id := v_cover_base;
  WHILE EXISTS (SELECT 1 FROM public.archive_items WHERE id = v_cover_id) LOOP
    v_cover_suffix := v_cover_suffix + 1;
    v_cover_id := v_cover_base || '-' || v_cover_suffix;
  END LOOP;

  v_showcase := CASE v_sub.pillar
    WHEN 'Cultura' THEN 'Arte'
    WHEN 'Saude' THEN 'Saude'
    WHEN 'Tecnologia' THEN 'Portfolios'
    ELSE NULL
  END;

  v_category := CASE v_sub.pillar
    WHEN 'Tecnologia' THEN 'Tecnologia e código'
    WHEN 'Saude' THEN 'Encontro e cuidado'
    WHEN 'Diversidade' THEN 'Encontro e cuidado'
    ELSE 'Documento e memória'
  END;

  v_motif := CASE v_sub.pillar
    WHEN 'Tecnologia' THEN 'rede-nos'
    WHEN 'Saude' THEN 'correntezas'
    WHEN 'Diversidade' THEN 'rede-nos'
    ELSE 'territorio'
  END;

  v_palette := CASE v_sub.pillar
    WHEN 'Tecnologia' THEN 'base'
    WHEN 'Saude' THEN 'tropical'
    WHEN 'Diversidade' THEN 'solar'
    ELSE 'pop'
  END;

  v_confirmation := CASE v_sub.epistemic
    WHEN 'fato-comprovado' THEN 'confirmado'
    WHEN 'memoria-relatada' THEN 'parcial'
    ELSE 'em-apuracao'
  END;

  v_year_match := regexp_match(coalesce(v_sub.year_label, ''), '((?:19|20)[0-9]{2})');
  IF v_year_match IS NOT NULL THEN
    v_year := v_year_match[1]::integer;
  ELSE
    v_year := NULL;
  END IF;

  -- 1) Insere primeiro em public.initiatives (necessário para a FK archive_items.project_slug)
  INSERT INTO public.initiatives (
    slug,
    title,
    eyebrow,
    kind,
    pillar,
    showcase,
    territory,
    year_label,
    status,
    epistemic,
    epistemic_note,
    featured_on_home,
    home_order,
    external_href,
    stack,
    summary,
    cover_media_id,
    sections,
    approval_status,
    is_public,
    submitted_by,
    reviewed_by,
    reviewed_at
  )
  VALUES (
    v_final_slug,
    v_sub.title,
    v_sub.eyebrow,
    v_sub.kind,
    v_sub.pillar,
    v_showcase,
    v_sub.territory,
    v_sub.year_label,
    v_sub.proposed_status,
    v_sub.epistemic,
    v_sub.epistemic_note,
    false,
    NULL,
    v_sub.external_href,
    v_sub.stack,
    v_sub.summary,
    v_cover_id,
    v_sub.sections,
    'approved',
    true,
    v_sub.user_id,
    (SELECT auth.uid()),
    now()
  );

  -- 2) Insere prancha editorial inicial em public.archive_items respeitando archive_publish_guardrail
  INSERT INTO public.archive_items (
    id,
    title,
    project_slug,
    event_group_id,
    event_group_label,
    year,
    year_display,
    territory,
    category,
    caption,
    context_note,
    epistemic,
    historical_record,
    chapter_number,
    aspect_hint,
    media,
    usage_authorized,
    authorization_note,
    provenance,
    confirmation_degree,
    exif_stripped,
    sensitive_content_checked,
    is_published
  )
  VALUES (
    v_cover_id,
    v_sub.title,
    v_final_slug,
    'iniciativas-comunidade',
    'Iniciativas enviadas pela rede',
    v_year,
    v_sub.year_label,
    v_sub.territory,
    v_category,
    v_sub.summary,
    coalesce(v_sub.epistemic_note, 'Registro criado a partir de submissão aprovada pela curadoria do Coletivo Inspira.'),
    v_sub.epistemic,
    (v_sub.proposed_status IN ('Histórico', 'A confirmar')),
    NULL,
    'landscape',
    jsonb_build_object(
      'type', 'editorial-representation',
      'motif', v_motif,
      'palette', v_palette,
      'code', upper(left(replace(v_final_slug, '-', ''), 8)),
      'headline', v_sub.title,
      'note', coalesce(v_sub.epistemic_note, v_sub.eyebrow)
    ),
    true,
    'Submissão comunitária aprovada pela curadoria administrativa do Coletivo Inspira.',
    'Portal de Membros (submissão ' || v_sub.id::text || ')',
    v_confirmation,
    true,
    true,
    true
  );

  -- 3) Atualiza submissão como aprovada
  UPDATE public.initiative_submissions
  SET
    status = 'approved',
    admin_notes = coalesce(p_admin_notes, admin_notes),
    approved_initiative_slug = v_final_slug,
    reviewed_by = (SELECT auth.uid()),
    reviewed_at = now()
  WHERE id = p_submission_id;

  RETURN v_final_slug;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_initiative_submission(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_initiative_submission(uuid, text) TO authenticated;

-- 11. Storage Bucket público para o Arquivo Vivo (apenas imagens sanitizadas e PDFs curados)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'arquivo-vivo',
  'arquivo-vivo',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "arquivo_vivo_storage_public_select" ON storage.objects;
CREATE POLICY "arquivo_vivo_storage_public_select"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'arquivo-vivo');

DROP POLICY IF EXISTS "arquivo_vivo_storage_admin_insert" ON storage.objects;
CREATE POLICY "arquivo_vivo_storage_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'arquivo-vivo' AND public.is_admin());

DROP POLICY IF EXISTS "arquivo_vivo_storage_admin_update" ON storage.objects;
CREATE POLICY "arquivo_vivo_storage_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'arquivo-vivo' AND public.is_admin())
  WITH CHECK (bucket_id = 'arquivo-vivo' AND public.is_admin());

DROP POLICY IF EXISTS "arquivo_vivo_storage_admin_delete" ON storage.objects;
CREATE POLICY "arquivo_vivo_storage_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'arquivo-vivo' AND public.is_admin());
