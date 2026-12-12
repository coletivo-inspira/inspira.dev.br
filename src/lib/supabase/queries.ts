import type {
  ArchiveItem,
  CatalogSnapshot,
  HistoryChapter,
  InitiativeRecord,
} from "@/domain/types";
import { isValidPublicMedia, sanitizePublicHref } from "@/domain/mediaAdapter";
import {
  ARCHIVE_ALLOWED_IMAGE_MIMES,
  stripImageMetadata,
  validateArchiveUploadCandidate,
  type ArchiveAllowedImageMime,
} from "@/lib/mediaSanitizer";
import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  AdminChapterLinksSnapshot,
  ArchiveItemRow,
  CreateInitiativeSubmissionInput,
  CreateMemberRegistrationInput,
  HistoryChapterRow,
  InitiativeRow,
  InitiativeSubmissionRow,
  MemberRegistrationRow,
  ProfileRow,
  UploadArchiveAssetInput,
  UpsertArchiveInput,
  UpsertChapterInput,
  UpsertInitiativeInput,
  UserRole,
} from "@/lib/supabase/types";

export const ARCHIVE_STORAGE_BUCKET = "arquivo-vivo";
export const CATALOG_UPDATED_EVENT = "inspira:catalog-updated";

export interface QueryMutationResult<T> {
  data: T | null;
  error: string | null;
}

export interface QueryDeleteResult {
  ok: boolean;
  error: string | null;
}

export function notifyCatalogUpdated(): void {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent(CATALOG_UPDATED_EVENT));
  }
}

export function slugifyText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function sanitizePathSegment(value: string): string {
  return slugifyText(value) || "item";
}

function mapChapterRow(
  row: HistoryChapterRow,
  initiativeSlugs: string[],
  archiveIds: string[],
): HistoryChapter {
  return {
    number: row.number,
    code: row.code,
    anchorId: row.anchor_id,
    title: row.title,
    periodLabel: row.period_label,
    timelineMark: row.timeline_mark,
    summary: row.summary,
    narrative: Array.isArray(row.narrative) ? row.narrative : [],
    epistemic: row.epistemic,
    ...(row.epistemic_note ? { epistemicNote: row.epistemic_note } : {}),
    initiativeSlugs,
    archiveIds,
  };
}

function mapInitiativeRow(
  row: InitiativeRow,
  relatedSlugs: string[],
  chapterNumbers: number[],
): InitiativeRecord {
  const externalHref = sanitizePublicHref(row.external_href);
  return {
    slug: row.slug,
    title: row.title,
    eyebrow: row.eyebrow,
    kind: row.kind,
    pillar: row.pillar,
    ...(row.showcase ? { showcase: row.showcase } : {}),
    territory: row.territory,
    yearLabel: row.year_label,
    status: row.status,
    epistemic: row.epistemic,
    ...(row.epistemic_note ? { epistemicNote: row.epistemic_note } : {}),
    featuredOnHome: row.featured_on_home,
    ...(externalHref ? { externalHref } : {}),
    ...(row.stack ? { stack: row.stack } : {}),
    summary: row.summary,
    coverMediaId: row.cover_media_id ?? `arq-${row.slug}-capa`,
    sections: row.sections ?? {},
    ...(relatedSlugs.length > 0 ? { relatedSlugs } : {}),
    ...(chapterNumbers.length > 0 ? { chapterNumbers } : {}),
  };
}

function mapArchiveRow(row: ArchiveItemRow): ArchiveItem {
  return {
    id: row.id,
    title: row.title,
    projectSlug: row.project_slug,
    eventGroupId: row.event_group_id,
    eventGroupLabel: row.event_group_label,
    year: row.year,
    yearDisplay: row.year_display,
    territory: row.territory,
    category: row.category,
    caption: row.caption,
    ...(row.context_note ? { contextNote: row.context_note } : {}),
    epistemic: row.epistemic,
    historicalRecord: row.historical_record,
    ...(row.chapter_number !== null ? { chapterNumber: row.chapter_number } : {}),
    aspectHint: row.aspect_hint,
    media: row.media,
    usageAuthorized: row.usage_authorized,
    ...(row.authorization_note
      ? { authorizationNote: row.authorization_note }
      : {}),
    ...(row.provenance ? { provenance: row.provenance } : {}),
    confirmationDegree: row.confirmation_degree,
    exifStripped: row.exif_stripped,
    sensitiveContentChecked: row.sensitive_content_checked,
  };
}

/**
 * Busca o catálogo público ao vivo do Supabase.
 * Retorna `null` se não houver configuração, em qualquer falha de rede/RLS
 * ou quando o banco ainda não tiver sido populado pelo seed (guardrail de fallback).
 */
export async function fetchLiveCatalogSnapshot(): Promise<CatalogSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }

  try {
    const [
      chaptersRes,
      initiativesRes,
      archiveRes,
      chapterInitiativesRes,
      chapterArchiveRes,
      initiativeRelationsRes,
      archiveInitiativeLinksRes,
    ] = await Promise.all([
      client
        .from("history_chapters")
        .select("*")
        .eq("published", true)
        .order("sort_order", { ascending: true })
        .order("number", { ascending: true }),
      client
        .from("initiatives")
        .select("*")
        .eq("approval_status", "approved")
        .eq("is_public", true)
        .order("display_order", { ascending: true })
        .order("title", { ascending: true }),
      client
        .from("archive_items")
        .select("*")
        .eq("is_published", true)
        .eq("usage_authorized", true)
        .eq("sensitive_content_checked", true)
        .order("display_order", { ascending: true })
        .order("id", { ascending: true }),
      client
        .from("chapter_initiatives")
        .select("*")
        .order("sort_order", { ascending: true }),
      client
        .from("chapter_archive_items")
        .select("*")
        .order("sort_order", { ascending: true }),
      client
        .from("initiative_relations")
        .select("*")
        .order("sort_order", { ascending: true }),
      client.from("archive_initiative_links").select("*"),
    ]);

    if (
      chaptersRes.error ||
      initiativesRes.error ||
      archiveRes.error ||
      chapterInitiativesRes.error ||
      chapterArchiveRes.error ||
      initiativeRelationsRes.error ||
      archiveInitiativeLinksRes.error
    ) {
      return null;
    }

    const chapterRows = chaptersRes.data ?? [];
    const initiativeRows = initiativesRes.data ?? [];
    const archiveRows = archiveRes.data ?? [];

    // Guardrail para banco recém-criado antes do seed
    if (chapterRows.length === 0 || initiativeRows.length === 0) {
      return null;
    }

    const chapterInitiativesMap = new Map<number, string[]>();
    const initiativeChaptersMap = new Map<string, number[]>();
    for (const link of chapterInitiativesRes.data ?? []) {
      const slugs = chapterInitiativesMap.get(link.chapter_number) ?? [];
      if (!slugs.includes(link.initiative_slug)) {
        slugs.push(link.initiative_slug);
      }
      chapterInitiativesMap.set(link.chapter_number, slugs);

      const nums = initiativeChaptersMap.get(link.initiative_slug) ?? [];
      if (!nums.includes(link.chapter_number)) {
        nums.push(link.chapter_number);
      }
      initiativeChaptersMap.set(link.initiative_slug, nums);
    }

    const chapterArchiveMap = new Map<number, string[]>();
    for (const link of chapterArchiveRes.data ?? []) {
      const ids = chapterArchiveMap.get(link.chapter_number) ?? [];
      if (!ids.includes(link.archive_id)) {
        ids.push(link.archive_id);
      }
      chapterArchiveMap.set(link.chapter_number, ids);
    }

    const relatedSlugsMap = new Map<string, string[]>();
    for (const rel of initiativeRelationsRes.data ?? []) {
      if (rel.source_slug === rel.related_slug) continue;
      const list = relatedSlugsMap.get(rel.source_slug) ?? [];
      if (!list.includes(rel.related_slug)) {
        list.push(rel.related_slug);
      }
      relatedSlugsMap.set(rel.source_slug, list);
    }

    const chapters = chapterRows.map((row) =>
      mapChapterRow(
        row,
        chapterInitiativesMap.get(row.number) ?? [],
        chapterArchiveMap.get(row.number) ?? [],
      ),
    );

    const orderedInitiativeRows = [...initiativeRows].sort((a, b) => {
      const featuredDiff = Number(b.featured_on_home) - Number(a.featured_on_home);
      if (featuredDiff !== 0) return featuredDiff;
      if (a.featured_on_home && b.featured_on_home) {
        const homeDiff = (a.home_order ?? Number.MAX_SAFE_INTEGER) - (b.home_order ?? Number.MAX_SAFE_INTEGER);
        if (homeDiff !== 0) return homeDiff;
      }
      return a.display_order - b.display_order || a.slug.localeCompare(b.slug, "pt-BR");
    });

    const initiatives = orderedInitiativeRows.map((row) =>
      mapInitiativeRow(
        row,
        relatedSlugsMap.get(row.slug) ?? [],
        (initiativeChaptersMap.get(row.slug) ?? []).sort((a, b) => a - b),
      ),
    );

    const archive = archiveRows.filter((row) => isValidPublicMedia(row.media)).map(mapArchiveRow);
    const archiveIds = new Set(archive.map((item) => item.id));
    const initiativeSlugs = new Set(initiatives.map((item) => item.slug));
    const archiveInitiativeLinks = (archiveInitiativeLinksRes.data ?? [])
      .filter((link) => archiveIds.has(link.archive_id) && initiativeSlugs.has(link.initiative_slug))
      .map((link) => ({ archiveId: link.archive_id, initiativeSlug: link.initiative_slug }));

    return {
      initiatives,
      archive,
      chapters,
      archiveInitiativeLinks,
    };
  } catch {
    return null;
  }
}

async function resolveAuthenticatedUserId(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const sessionRes = await client.auth.getSession();
  if (sessionRes.data.session?.user?.id) {
    return sessionRes.data.session.user.id;
  }
  if (typeof client.auth.getUser === "function") {
    const userRes = await client.auth.getUser();
    return userRes.data.user?.id ?? null;
  }
  return null;
}

/* ==========================================================================
   APIs de Membro (Portal de Membros)
   ========================================================================== */

export async function listMyInitiativeSubmissions(): Promise<
  InitiativeSubmissionRow[]
> {
  const client = getSupabaseClient();
  if (!client) return [];

  const userId = await resolveAuthenticatedUserId();
  if (!userId) return [];

  const { data, error } = await client
    .from("initiative_submissions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createInitiativeSubmission(
  input: CreateInitiativeSubmissionInput,
): Promise<QueryMutationResult<InitiativeSubmissionRow>> {
  const externalHref = sanitizePublicHref(input.externalHref);
  if (input.externalHref?.trim() && !externalHref) {
    return { data: null, error: "Informe um link HTTP(S) ou um caminho interno seguro." };
  }
  const client = getSupabaseClient();
  if (!client) {
    return {
      data: null,
      error: "Supabase não configurado neste ambiente.",
    };
  }

  const userId = await resolveAuthenticatedUserId();
  if (!userId) {
    return {
      data: null,
      error: "Faça login para enviar uma iniciativa para aprovação.",
    };
  }

  const proposedSlug = slugifyText(input.proposedSlug || input.title);
  if (!proposedSlug || !input.title.trim() || !input.eyebrow.trim() || !input.summary.trim()) {
    return {
      data: null,
      error: "Preencha título, subtítulo, identificador e resumo da iniciativa.",
    };
  }

  const { data, error } = await client
    .from("initiative_submissions")
    .insert({
      user_id: userId,
      proposed_slug: proposedSlug,
      title: input.title.trim(),
      eyebrow: input.eyebrow.trim(),
      kind: input.kind,
      pillar: input.pillar,
      territory: input.territory,
      year_label: input.yearLabel.trim() || "Em apuração",
      proposed_status: input.proposedStatus,
      external_href: externalHref ?? null,
      stack: input.stack?.trim() || null,
      summary: input.summary.trim(),
      sections: input.sections ?? {},
      epistemic: input.epistemic ?? "memoria-relatada",
      epistemic_note: input.epistemicNote?.trim() || null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data, error: null };
}

export async function listMyRegistrations(): Promise<MemberRegistrationRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const userId = await resolveAuthenticatedUserId();
  if (!userId) return [];

  const { data, error } = await client
    .from("member_registrations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createMemberRegistration(
  input: CreateMemberRegistrationInput,
): Promise<QueryMutationResult<MemberRegistrationRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      data: null,
      error: "Supabase não configurado neste ambiente.",
    };
  }

  const userId = await resolveAuthenticatedUserId();
  if (!userId) {
    return {
      data: null,
      error: "Faça login para enviar sua inscrição ou manifestação de interesse.",
    };
  }

  if (!input.privacyConsent) {
    return {
      data: null,
      error: "É necessário concordar com a política de privacidade do portal.",
    };
  }

  if (
    !input.fullName.trim() ||
    !input.contactEmail.trim() ||
    !input.motivation.trim()
  ) {
    return {
      data: null,
      error: "Preencha nome completo, e-mail de contato e motivação.",
    };
  }

  const { data, error } = await client
    .from("member_registrations")
    .insert({
      user_id: userId,
      submission_type: input.submissionType,
      target_initiative_slug: input.targetInitiativeSlug || null,
      target_pillar: input.targetPillar || null,
      full_name: input.fullName.trim(),
      contact_email: input.contactEmail.trim().toLowerCase(),
      contact_phone: input.contactPhone?.trim() || null,
      territory: input.territory?.trim() || null,
      motivation: input.motivation.trim(),
      availability: input.availability?.trim() || null,
      privacy_consent: true,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data, error: null };
}

/* ==========================================================================
   APIs Administrativas (Painel Admin)
   ========================================================================== */

export async function listAllChaptersAdmin(): Promise<HistoryChapterRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("history_chapters")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("number", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function upsertChapterAdmin(
  input: UpsertChapterInput,
): Promise<QueryMutationResult<HistoryChapterRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const { data, error } = await client
    .from("history_chapters")
    .upsert({
      number: input.number,
      code: input.code.trim(),
      anchor_id: input.anchor_id.trim(),
      title: input.title.trim(),
      period_label: input.period_label.trim(),
      timeline_mark: input.timeline_mark.trim(),
      summary: input.summary.trim(),
      narrative: input.narrative.map((line) => line.trim()).filter(Boolean),
      epistemic: input.epistemic,
      epistemic_note: input.epistemic_note?.trim() || null,
      published: input.published,
      sort_order: input.sort_order ?? input.number,
    })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  notifyCatalogUpdated();
  return { data, error: null };
}

export async function listAllInitiativesAdmin(): Promise<InitiativeRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("initiatives")
    .select("*")
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function upsertInitiativeAdmin(
  input: UpsertInitiativeInput,
): Promise<QueryMutationResult<InitiativeRow>> {
  const externalHref = sanitizePublicHref(input.external_href);
  if (input.external_href?.trim() && !externalHref) {
    return { data: null, error: "Informe um link HTTP(S) ou um caminho interno seguro." };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const normalizedSlug = slugifyText(input.slug);
  if (!normalizedSlug) {
    return { data: null, error: "Slug da iniciativa inválido." };
  }

  const { data, error } = await client
    .from("initiatives")
    .upsert({
      slug: normalizedSlug,
      title: input.title.trim(),
      eyebrow: input.eyebrow.trim(),
      kind: input.kind,
      pillar: input.pillar,
      showcase: input.showcase ?? null,
      territory: input.territory,
      year_label: input.year_label.trim(),
      status: input.status,
      epistemic: input.epistemic,
      epistemic_note: input.epistemic_note?.trim() || null,
      featured_on_home: input.featured_on_home,
      home_order: input.home_order ?? null,
      external_href: externalHref ?? null,
      stack: input.stack?.trim() || null,
      summary: input.summary.trim(),
      cover_media_id: input.cover_media_id?.trim() || null,
      sections: input.sections ?? {},
      approval_status: input.approval_status,
      is_public: input.is_public,
      display_order: input.display_order ?? 100,
    })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  notifyCatalogUpdated();
  return { data, error: null };
}

export async function deleteInitiativeAdmin(
  slug: string,
): Promise<QueryDeleteResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: "Supabase não configurado." };
  }

  const { error } = await client.from("initiatives").delete().eq("slug", slug);

  if (error) {
    const code = (error as { code?: string }).code;
    if (
      code === "23503" ||
      /foreign key|archive_items|violates/i.test(error.message)
    ) {
      return {
        ok: false,
        error:
          "Não é possível excluir esta iniciativa porque existem registros do Arquivo Vivo vinculados a ela (project_slug). Desvincule ou remova os registros do acervo antes de excluir.",
      };
    }
    return { ok: false, error: error.message };
  }

  notifyCatalogUpdated();
  return { ok: true, error: null };
}

export async function listAllArchiveAdmin(): Promise<ArchiveItemRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("archive_items")
    .select("*")
    .order("display_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function upsertArchiveAdmin(
  input: UpsertArchiveInput,
): Promise<QueryMutationResult<ArchiveItemRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  if (input.is_published) {
    if (!input.usage_authorized) {
      return {
        data: null,
        error:
          "É obrigatório registrar autorização de uso antes de publicar no Arquivo Vivo.",
      };
    }
    if (!input.sensitive_content_checked) {
      return {
        data: null,
        error:
          "Confirme a verificação anti-dados sensíveis antes de publicar.",
      };
    }
    if (!input.authorization_note || input.authorization_note.trim().length < 3) {
      return {
        data: null,
        error:
          "Informe uma nota de autorização de uso (mínimo de 3 caracteres).",
      };
    }
    if (!input.provenance || input.provenance.trim().length < 3) {
      return {
        data: null,
        error: "Informe a procedência do item antes de publicar.",
      };
    }
    const isImage =
      input.file_mime_type?.startsWith("image/") ||
      (input.media.type === "local" ||
        (input.media.type !== "editorial-representation" && input.media.mediaType === "image"));
    if (isImage && !input.exif_stripped) {
      return {
        data: null,
        error:
          "Imagens públicas exigem remoção prévia de metadados EXIF antes da publicação.",
      };
    }
  }

  const { data, error } = await client
    .from("archive_items")
    .upsert({
      id: input.id.trim(),
      title: input.title.trim(),
      project_slug: input.project_slug,
      event_group_id: input.event_group_id.trim(),
      event_group_label: input.event_group_label.trim(),
      year: input.year,
      year_display: input.year_display.trim(),
      territory: input.territory,
      category: input.category,
      caption: input.caption.trim(),
      context_note: input.context_note?.trim() || null,
      epistemic: input.epistemic,
      historical_record: input.historical_record,
      chapter_number: input.chapter_number,
      aspect_hint: input.aspect_hint,
      media: input.media,
      usage_authorized: input.usage_authorized,
      authorization_note: input.authorization_note?.trim() || null,
      provenance: input.provenance?.trim() || null,
      confirmation_degree: input.confirmation_degree,
      exif_stripped: input.exif_stripped,
      sensitive_content_checked: input.sensitive_content_checked,
      storage_bucket: input.storage_bucket ?? null,
      storage_path: input.storage_path ?? null,
      file_mime_type: input.file_mime_type ?? null,
      is_published: input.is_published,
      display_order: input.display_order ?? 100,
    })
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  notifyCatalogUpdated();
  return { data, error: null };
}

export async function uploadArchiveAssetAdmin(
  input: UploadArchiveAssetInput,
): Promise<QueryMutationResult<ArchiveItemRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  // O bucket `arquivo-vivo` é público: impedir rascunhos não publicados nele
  if (!input.isPublished) {
    return {
      data: null,
      error:
        "O bucket público 'arquivo-vivo' aceita apenas itens prontos para publicação (is_published: true). Conclua a curadoria e marque para publicar antes do upload.",
    };
  }

  const validation = await validateArchiveUploadCandidate({
    file: input.file,
    title: input.title,
    caption: input.caption,
    contextNote: input.contextNote,
    usageAuthorized: input.usageAuthorized,
    authorizationNote: input.authorizationNote,
    provenance: input.provenance,
    confirmationDegree: input.confirmationDegree,
    sensitiveContentChecked: input.sensitiveContentChecked,
    epistemic: input.epistemic,
  });

  if (!validation.ok) {
    return {
      data: null,
      error: validation.errors.join(" "),
    };
  }

  let uploadBytes = validation.bytes;
  let effectiveMime = validation.detectedMime;
  let exifStripped = false;
  let sanitizedFileName = input.file.name || `${input.id}.pdf`;

  const isImage = ARCHIVE_ALLOWED_IMAGE_MIMES.includes(
    validation.detectedMime as ArchiveAllowedImageMime,
  );

  if (isImage) {
    const stripped = await stripImageMetadata(input.file, validation.bytes);
    uploadBytes = stripped.bytes;
    effectiveMime = stripped.mimeType;
    exifStripped = stripped.exifStripped;
    sanitizedFileName = stripped.fileName;
  }

  const ext =
    effectiveMime === "application/pdf"
      ? ".pdf"
      : effectiveMime === "image/png"
        ? ".png"
        : effectiveMime === "image/webp"
          ? ".webp"
          : ".jpg";

  const storagePath = `acervo/${sanitizePathSegment(input.projectSlug)}/${sanitizePathSegment(input.id)}-${Date.now()}${ext}`;
  const uploadPayload =
    typeof Blob !== "undefined"
      ? new Blob([new Uint8Array(uploadBytes)], { type: effectiveMime })
      : uploadBytes;

  const { error: uploadError } = await client.storage
    .from(ARCHIVE_STORAGE_BUCKET)
    .upload(storagePath, uploadPayload, {
      contentType: effectiveMime,
      upsert: false,
    });

  if (uploadError) {
    return {
      data: null,
      error: `Falha no envio para o Storage (${sanitizedFileName}): ${uploadError.message}`,
    };
  }

  const { data: publicUrlData } = client.storage
    .from(ARCHIVE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  const publicUrl = publicUrlData.publicUrl;

  const { data, error: dbError } = await client
    .from("archive_items")
    .upsert({
      id: input.id.trim(),
      title: input.title.trim(),
      project_slug: input.projectSlug,
      event_group_id: input.eventGroupId.trim(),
      event_group_label: input.eventGroupLabel.trim(),
      year: input.year,
      year_display: input.yearDisplay.trim(),
      territory: input.territory,
      category: input.category,
      caption: input.caption.trim(),
      context_note: input.contextNote?.trim() || null,
      epistemic: input.epistemic,
      historical_record: input.historicalRecord,
      chapter_number: input.chapterNumber ?? null,
      aspect_hint: input.aspectHint,
      media: {
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: publicUrl,
        mediaType: effectiveMime === "application/pdf" ? "document" : "image",
        width: input.width ?? 1200,
        height: input.height ?? 900,
      },
      usage_authorized: true,
      authorization_note: input.authorizationNote.trim(),
      provenance: input.provenance.trim(),
      confirmation_degree: input.confirmationDegree,
      exif_stripped: exifStripped,
      sensitive_content_checked: true,
      storage_bucket: ARCHIVE_STORAGE_BUCKET,
      storage_path: storagePath,
      file_mime_type: effectiveMime,
      is_published: true,
      display_order: input.displayOrder ?? 100,
    })
    .select("*")
    .single();

  if (dbError || !data) {
    // Rollback do objeto no Storage caso o upsert no banco falhe
    await client.storage.from(ARCHIVE_STORAGE_BUCKET).remove([storagePath]);
    return {
      data: null,
      error:
        dbError?.message ??
        "Erro ao salvar o registro do Arquivo Vivo no banco; upload revertido.",
    };
  }

  notifyCatalogUpdated();
  return { data, error: null };
}

export async function deleteArchiveAdmin(
  id: string,
): Promise<QueryDeleteResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: "Supabase não configurado." };
  }

  const { data: existing } = await client
    .from("archive_items")
    .select("storage_bucket, storage_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("archive_items").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  if (existing?.storage_bucket && existing.storage_path) {
    await client.storage
      .from(existing.storage_bucket)
      .remove([existing.storage_path]);
  }

  notifyCatalogUpdated();
  return { ok: true, error: null };
}

export async function getChapterLinksAdmin(): Promise<AdminChapterLinksSnapshot> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      chapterInitiatives: [],
      chapterArchiveItems: [],
      initiativeRelations: [],
      archiveInitiativeLinks: [],
    };
  }

  const [ciRes, caRes, irRes, aiRes] = await Promise.all([
    client
      .from("chapter_initiatives")
      .select("*")
      .order("sort_order", { ascending: true }),
    client
      .from("chapter_archive_items")
      .select("*")
      .order("sort_order", { ascending: true }),
    client
      .from("initiative_relations")
      .select("*")
      .order("sort_order", { ascending: true }),
    client.from("archive_initiative_links").select("*"),
  ]);

  if (ciRes.error) throw new Error(ciRes.error.message);
  if (caRes.error) throw new Error(caRes.error.message);
  if (irRes.error) throw new Error(irRes.error.message);
  if (aiRes.error) throw new Error(aiRes.error.message);

  return {
    chapterInitiatives: ciRes.data ?? [],
    chapterArchiveItems: caRes.data ?? [],
    initiativeRelations: irRes.data ?? [],
    archiveInitiativeLinks: aiRes.data ?? [],
  };
}

export async function syncChapterLinksAdmin(
  chapterNumber: number,
  initiativeSlugs: string[],
  archiveIds: string[],
): Promise<QueryDeleteResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: "Supabase não configurado." };
  }

  const uniqueSlugs = [...new Set(initiativeSlugs.filter(Boolean))];
  const uniqueArchiveIds = [...new Set(archiveIds.filter(Boolean))];

  const delInit = await client
    .from("chapter_initiatives")
    .delete()
    .eq("chapter_number", chapterNumber);
  if (delInit.error) {
    return { ok: false, error: delInit.error.message };
  }

  if (uniqueSlugs.length > 0) {
    const insInit = await client.from("chapter_initiatives").insert(
      uniqueSlugs.map((slug, index) => ({
        chapter_number: chapterNumber,
        initiative_slug: slug,
        sort_order: index + 1,
      })),
    );
    if (insInit.error) {
      return { ok: false, error: insInit.error.message };
    }
  }

  const delArch = await client
    .from("chapter_archive_items")
    .delete()
    .eq("chapter_number", chapterNumber);
  if (delArch.error) {
    return { ok: false, error: delArch.error.message };
  }

  if (uniqueArchiveIds.length > 0) {
    const insArch = await client.from("chapter_archive_items").insert(
      uniqueArchiveIds.map((archiveId, index) => ({
        chapter_number: chapterNumber,
        archive_id: archiveId,
        sort_order: index + 1,
      })),
    );
    if (insArch.error) {
      return { ok: false, error: insArch.error.message };
    }
  }

  notifyCatalogUpdated();
  return { ok: true, error: null };
}

export async function syncInitiativeRelationsAdmin(
  sourceSlug: string,
  relatedSlugs: string[],
  archiveIds?: string[],
): Promise<QueryDeleteResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: "Supabase não configurado." };
  }

  const uniqueRelated = [
    ...new Set(relatedSlugs.filter((slug) => Boolean(slug) && slug !== sourceSlug)),
  ];

  const delRel = await client
    .from("initiative_relations")
    .delete()
    .eq("source_slug", sourceSlug);
  if (delRel.error) {
    return { ok: false, error: delRel.error.message };
  }

  if (uniqueRelated.length > 0) {
    const insRel = await client.from("initiative_relations").insert(
      uniqueRelated.map((relatedSlug, index) => ({
        source_slug: sourceSlug,
        related_slug: relatedSlug,
        sort_order: index + 1,
      })),
    );
    if (insRel.error) {
      return { ok: false, error: insRel.error.message };
    }
  }

  if (archiveIds !== undefined) {
    const uniqueArchive = [...new Set(archiveIds.filter(Boolean))];
    const delLinks = await client
      .from("archive_initiative_links")
      .delete()
      .eq("initiative_slug", sourceSlug);
    if (delLinks.error) {
      return { ok: false, error: delLinks.error.message };
    }

    if (uniqueArchive.length > 0) {
      const insLinks = await client.from("archive_initiative_links").insert(
        uniqueArchive.map((archiveId) => ({
          archive_id: archiveId,
          initiative_slug: sourceSlug,
        })),
      );
      if (insLinks.error) {
        return { ok: false, error: insLinks.error.message };
      }
    }
  }

  notifyCatalogUpdated();
  return { ok: true, error: null };
}

export async function listPendingSubmissionsAdmin(): Promise<
  InitiativeSubmissionRow[]
> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("initiative_submissions")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function listAllSubmissionsAdmin(): Promise<
  InitiativeSubmissionRow[]
> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("initiative_submissions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function listAllRegistrationsAdmin(): Promise<
  MemberRegistrationRow[]
> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("member_registrations")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function approveInitiativeSubmissionAdmin(
  submissionId: string,
  adminNotes?: string,
): Promise<QueryMutationResult<string>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const { data, error } = await client.rpc("approve_initiative_submission", {
    p_submission_id: submissionId,
    p_admin_notes: adminNotes?.trim() || null,
  });

  if (error) {
    return { data: null, error: error.message };
  }

  notifyCatalogUpdated();
  return { data: data ?? null, error: null };
}

export async function rejectInitiativeSubmissionAdmin(
  submissionId: string,
  adminNotes?: string,
): Promise<QueryMutationResult<InitiativeSubmissionRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const reviewerId = await resolveAuthenticatedUserId();
  const { data, error } = await client
    .from("initiative_submissions")
    .update({
      status: "rejected",
      admin_notes: adminNotes?.trim() || null,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", submissionId)
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data, error: null };
}

export async function reviewRegistrationAdmin(
  registrationId: string,
  status: "approved" | "rejected",
  adminNotes?: string,
): Promise<QueryMutationResult<MemberRegistrationRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const reviewerId = await resolveAuthenticatedUserId();
  const { data, error } = await client
    .from("member_registrations")
    .update({
      status,
      admin_notes: adminNotes?.trim() || null,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", registrationId)
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data, error: null };
}

export async function listProfilesAdmin(): Promise<ProfileRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function updateUserRoleAdmin(
  profileId: string,
  role: UserRole,
): Promise<QueryMutationResult<ProfileRow>> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: "Supabase não configurado." };
  }

  const { data, error } = await client
    .from("profiles")
    .update({ role })
    .eq("id", profileId)
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data, error: null };
}
