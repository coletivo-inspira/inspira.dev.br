import { withBasePath } from "@/lib/basePath";
import type { MediaOrigin } from "@/domain/types";

export type ResolvedMedia =
  | {
      kind: "local";
      src: string;
      width: number;
      height: number;
      mediaType: "image" | "video";
      posterSrc?: string;
      preserveVintage: boolean;
    }
  | {
      kind: "editorial-representation";
      motif:
        | "correntezas"
        | "tipografico"
        | "cartaz-historico"
        | "rede-nos"
        | "territorio";
      palette: "base" | "solar" | "pop" | "tropical";
      code: string;
      headline: string;
      note: string;
    }
  | {
      kind: "external-curated";
      provider: "google-drive-curated" | "cdn-permanente";
      src: string;
      stableId: string;
      mediaType: "image" | "video" | "document";
      posterSrc?: string;
      width: number;
      height: number;
    };

const EPHEMERAL_GOOGLE_PHOTOS_PATTERNS = [
  /lh\d+\.googleusercontent\.com/i,
  /googleusercontent\.com/i,
  /photos\.google\.com/i,
  /photos\.app\.goo\.gl/i,
];

const UNSAFE_URI_SCHEME_PATTERN = /^\s*(javascript|data|vbscript):/i;

function assertSafeMediaReference(value: string | undefined, context: string): void {
  if (!value) return;
  for (const pattern of EPHEMERAL_GOOGLE_PHOTOS_PATTERNS) {
    if (pattern.test(value)) {
      throw new Error(
        `Origem de mídia bloqueada (${context}): links efêmeros do Google Photos não são permitidos no catálogo público.`,
      );
    }
  }
  if (UNSAFE_URI_SCHEME_PATTERN.test(value)) {
    throw new Error(
      `Origem de mídia bloqueada (${context}): esquema de URL inseguro não é permitido no catálogo público.`,
    );
  }
}

function assertValidCdnPermanenteUrl(value: string, context: string): void {
  assertSafeMediaReference(value, context);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      `Origem de mídia inválida (${context}): URL de cdn-permanente deve ser absoluta (https://).`,
    );
  }
  const isHttps = parsed.protocol === "https:";
  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");

  if (!isHttps && !isLocalHttp) {
    throw new Error(
      `Origem de mídia bloqueada (${context}): cdn-permanente aceita apenas URLs https:// (ou http://localhost / http://127.0.0.1 em ambiente local).`,
    );
  }
}

function resolveCuratedExternalSrc(
  provider: "google-drive-curated" | "cdn-permanente",
  stableId: string,
  fallbackSrc?: string,
): string {
  if (fallbackSrc) {
    return withBasePath(fallbackSrc);
  }
  if (provider === "cdn-permanente") {
    assertValidCdnPermanenteUrl(stableId, "external-curated.stableId");
    return stableId;
  }
  return `https://drive.google.com/uc?export=view&id=${encodeURIComponent(stableId)}`;
}

/**
 * Seam único de resolução de mídia do catálogo.
 * Isola rotas locais (via withBasePath), representações editoriais e fontes externas curadas,
 * bloqueando URLs efêmeras do Google Photos antes que cheguem à UI.
 */
export function resolveMedia(media: MediaOrigin): ResolvedMedia {
  if (media.type === "local") {
    assertSafeMediaReference(media.src, "local.src");
    assertSafeMediaReference(media.posterSrc, "local.posterSrc");
    return {
      kind: "local",
      src: withBasePath(media.src),
      width: media.width,
      height: media.height,
      mediaType: media.mediaType ?? "image",
      ...(media.posterSrc ? { posterSrc: withBasePath(media.posterSrc) } : {}),
      preserveVintage: Boolean(media.preserveVintage),
    };
  }

  if (media.type === "editorial-representation") {
    return {
      kind: "editorial-representation",
      motif: media.motif,
      palette: media.palette,
      code: media.code.trim(),
      headline: media.headline.trim(),
      note: media.note.trim(),
    };
  }

  assertSafeMediaReference(media.stableId, "external-curated.stableId");
  assertSafeMediaReference(media.fallbackSrc, "external-curated.fallbackSrc");
  assertSafeMediaReference(media.posterSrc, "external-curated.posterSrc");

  return {
    kind: "external-curated",
    provider: media.provider,
    src: resolveCuratedExternalSrc(
      media.provider,
      media.stableId,
      media.fallbackSrc,
    ),
    stableId: media.stableId,
    mediaType: media.mediaType,
    ...(media.posterSrc ? { posterSrc: withBasePath(media.posterSrc) } : {}),
    width: media.width,
    height: media.height,
  };
}

/** Links públicos de iniciativas: somente HTTP(S) absoluto ou caminho interno inequívoco. */
export function sanitizePublicHref(value: unknown): string | undefined {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f\\]/.test(value)) return undefined;
  const href = value.trim();
  if (!href) return undefined;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (!/^https?:\/\//i.test(href)) return undefined;
  try {
    const url = new URL(href);
    return url.hostname && (url.protocol === "https:" || url.protocol === "http:")
      ? href
      : undefined;
  } catch {
    return undefined;
  }
}

/** Valida JSON vindo do banco antes de entregar a mídia ao render público. */
export function isValidPublicMedia(value: unknown): value is MediaOrigin {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const media = value as Record<string, unknown>;
  const text = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
  const validRef = (v: unknown) => text(v) && Boolean(sanitizePublicHref(v));
  const optionalRef = (v: unknown) => v === undefined || validRef(v);
  if (media.type === "editorial-representation") {
    if (!["correntezas", "tipografico", "cartaz-historico", "rede-nos", "territorio"].includes(String(media.motif)) ||
        !["base", "solar", "pop", "tropical"].includes(String(media.palette)) ||
        !text(media.code) || !text(media.headline) || !text(media.note)) return false;
  } else {
    const positive = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
    if (!positive(media.width) || !positive(media.height) || !optionalRef(media.posterSrc)) return false;
    if (media.type === "local") {
      if (!validRef(media.src) || (media.mediaType !== undefined && media.mediaType !== "image" && media.mediaType !== "video")) return false;
    } else if (media.type === "external-curated") {
      if ((media.provider !== "cdn-permanente" && media.provider !== "google-drive-curated") ||
          !text(media.stableId) || !optionalRef(media.fallbackSrc) ||
          !["image", "video", "document"].includes(String(media.mediaType))) return false;
      if (media.provider === "cdn-permanente") {
        try {
          assertValidCdnPermanenteUrl(media.stableId, "external-curated.stableId");
        } catch { return false; }
      }
    } else return false;
  }
  try {
    resolveMedia(value as MediaOrigin);
    return true;
  } catch {
    return false;
  }
}
