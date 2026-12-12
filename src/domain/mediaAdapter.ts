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
