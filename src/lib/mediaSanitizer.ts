import type { ConfirmationDegree, EpistemicLevel } from "@/domain/types";

export const ARCHIVE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const ARCHIVE_ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ARCHIVE_ALLOWED_MIME_TYPES = [
  ...ARCHIVE_ALLOWED_IMAGE_MIMES,
  "application/pdf",
] as const;

export type ArchiveAllowedImageMime = (typeof ARCHIVE_ALLOWED_IMAGE_MIMES)[number];
export type ArchiveAllowedMime = (typeof ARCHIVE_ALLOWED_MIME_TYPES)[number];

export const FORBIDDEN_ARCHIVE_EXTENSIONS = [
  ".xlsx",
  ".xls",
  ".xlsm",
  ".csv",
  ".tsv",
  ".ods",
  ".doc",
  ".docx",
  ".eml",
  ".msg",
  ".numbers",
  ".pages",
] as const;

const FORBIDDEN_ARCHIVE_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/vnd.ms-excel.sheet.macroenabled.12",
  "text/csv",
  "text/tab-separated-values",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "message/rfc822",
  "application/vnd.ms-outlook",
  "application/x-iwork-numbers-sffnumbers",
  "application/x-iwork-pages-sffpages",
]);

const SENSITIVE_KEYWORDS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(convidados?|guest\s*list|guestlist|rsvp)\b/i,
    reason: "indício de lista de convidados",
  },
  {
    pattern: /\b(financeir[oa]s?|financial|balancete|extrato\s+bancario|folha\s+de\s+pagamento|faturamento|nota\s+fiscal|recibos?|pix|comprovantes?)\b/i,
    reason: "indício de dados financeiros",
  },
  {
    pattern: /\b(clinic[oa]s?|clinical|prontuario|anamnese|diagnostico|paciente)\b/i,
    reason: "indício de dados clínicos",
  },
  {
    pattern: /\b(formulario\s+preenchido|filled\s*form|respostas\s+do\s+formulario|ficha\s+de\s+inscricao|ficha\s*inscricao\s*preenchida|cadastro\s+preenchido)\b/i,
    reason: "indício de formulário preenchido",
  },
];

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const PNG_METADATA_CHUNKS = new Set(["exif", "text", "itxt", "ztxt", "time"]);
const MIME_BY_EXTENSION: Readonly<Record<string, ArchiveAllowedMime>> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};
const VALID_CONFIRMATION_DEGREES = new Set<ConfirmationDegree>([
  "confirmado",
  "parcial",
  "em-apuracao",
]);

function normalizeForKeywordScan(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]+/g, " ")
    .toLowerCase();
}

export function normalizeDeclaredMime(mime: string | undefined | null): string {
  const cleaned = (mime ?? "").trim().toLowerCase();
  if (cleaned === "image/jpg") return "image/jpeg";
  return cleaned;
}

export function getExtensionFromFileName(fileName: string): string {
  const base = fileName.trim().toLowerCase();
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot) : "";
}

export function detectMimeFromMagicBytes(
  bytes: Uint8Array,
): ArchiveAllowedMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    PNG_SIGNATURE.every((expected, idx) => bytes[idx] === expected)
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return "image/webp";
  }

  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  ) {
    return "application/pdf";
  }

  return null;
}

export function findSensitiveKeywordMatch(
  text: string | undefined | null,
): string | null {
  if (!text) return null;
  const normalized = normalizeForKeywordScan(text);
  for (const rule of SENSITIVE_KEYWORDS) {
    if (rule.pattern.test(normalized)) {
      return rule.reason;
    }
  }
  return null;
}

export interface ArchiveUploadValidationInput {
  file: Pick<File, "name" | "type" | "size" | "arrayBuffer">;
  bytes?: Uint8Array;
  title?: string;
  caption?: string;
  contextNote?: string;
  usageAuthorized: boolean;
  authorizationNote: string;
  provenance: string;
  confirmationDegree: ConfirmationDegree | string;
  sensitiveContentChecked: boolean;
  epistemic?: EpistemicLevel;
}

export interface ArchiveUploadValidationSuccess {
  ok: true;
  detectedMime: ArchiveAllowedMime;
  bytes: Uint8Array;
}

export interface ArchiveUploadValidationFailure {
  ok: false;
  errors: string[];
}

export type ArchiveUploadValidationResult =
  | ArchiveUploadValidationSuccess
  | ArchiveUploadValidationFailure;

export async function validateArchiveUploadCandidate(
  input: ArchiveUploadValidationInput,
): Promise<ArchiveUploadValidationResult> {
  const errors: string[] = [];
  const fileName = input.file.name || "";
  const ext = getExtensionFromFileName(fileName);
  const declaredMime = normalizeDeclaredMime(input.file.type);

  if (
    FORBIDDEN_ARCHIVE_EXTENSIONS.includes(
      ext as (typeof FORBIDDEN_ARCHIVE_EXTENSIONS)[number],
    )
  ) {
    errors.push(
      `Extensão "${ext}" bloqueada: planilhas, documentos editáveis e e-mails não podem ser publicados no Arquivo Vivo.`,
    );
  }

  if (declaredMime && FORBIDDEN_ARCHIVE_MIMES.has(declaredMime)) {
    errors.push(
      `Tipo MIME "${declaredMime}" bloqueado pela política de privacidade do Arquivo Vivo.`,
    );
  }

  if (
    declaredMime &&
    !ARCHIVE_ALLOWED_MIME_TYPES.includes(declaredMime as ArchiveAllowedMime)
  ) {
    errors.push(
      `Tipo de arquivo não permitido ("${declaredMime}"). Envie apenas JPEG, PNG, WebP ou PDF.`,
    );
  }

  if (!Number.isFinite(input.file.size) || input.file.size <= 0) {
    errors.push("O arquivo selecionado está vazio.");
  } else if (input.file.size > ARCHIVE_MAX_BYTES) {
    errors.push("O arquivo excede o limite máximo de 10 MB.");
  }

  const bytes = input.bytes ?? new Uint8Array(await input.file.arrayBuffer());
  const detectedMime = detectMimeFromMagicBytes(bytes);

  if (!detectedMime) {
    errors.push(
      "Assinatura binária (magic bytes) inválida ou não suportada. Envie um JPEG, PNG, WebP ou PDF autêntico.",
    );
  } else if (declaredMime && declaredMime !== detectedMime) {
    errors.push(
      `Conteúdo do arquivo (${detectedMime}) não corresponde ao tipo declarado (${declaredMime}).`,
    );
  }

  if (detectedMime && MIME_BY_EXTENSION[ext] !== detectedMime) {
    errors.push(`A extensão do arquivo ("${ext}") não corresponde ao conteúdo (${detectedMime}).`);
  }

  const textChecks: Array<{ label: string; value?: string }> = [
    { label: "nome do arquivo", value: fileName },
    { label: "título", value: input.title },
    { label: "legenda", value: input.caption },
    { label: "nota de contexto", value: input.contextNote },
    { label: "procedência", value: input.provenance },
    { label: "autorização de uso", value: input.authorizationNote },
  ];

  for (const field of textChecks) {
    const match = findSensitiveKeywordMatch(field.value);
    if (match) {
      errors.push(
        `Conteúdo bloqueado em ${field.label} (${match}). Planilhas de convidados, dados financeiros, dados clínicos e formulários preenchidos não são permitidos.`,
      );
    }
  }

  if (input.usageAuthorized !== true) {
    errors.push(
      "É obrigatório confirmar que há autorização de uso para publicar este registro.",
    );
  }

  if (input.authorizationNote.trim().length < 3) {
    errors.push(
      "Informe uma nota de autorização de uso (mínimo de 3 caracteres).",
    );
  }

  if (input.provenance.trim().length < 3) {
    errors.push(
      "Informe a procedência do registro no acervo (mínimo de 3 caracteres).",
    );
  }

  if (!VALID_CONFIRMATION_DEGREES.has(input.confirmationDegree as ConfirmationDegree)) {
    errors.push(
      "Selecione um grau de confirmação histórica válido (confirmado, parcial ou em-apuracao).",
    );
  }

  if (input.sensitiveContentChecked !== true) {
    errors.push(
      "Confirme a declaração de que o item não contém dados sensíveis ou formulários preenchidos.",
    );
  }

  if (errors.length > 0 || !detectedMime) {
    return { ok: false, errors };
  }

  return { ok: true, detectedMime, bytes };
}

export function hasJpegExifApp1Marker(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error("Assinatura JPEG (SOI) inválida.");
  }

  let offset = 2;
  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    while (offset + 1 < bytes.length && bytes[offset + 1] === 0xff) {
      offset += 1;
    }
    if (offset + 1 >= bytes.length) break;

    const marker = bytes[offset + 1];
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) break;
    const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (segmentLength < 2 || offset + 2 + segmentLength > bytes.length) {
      throw new Error("Segmento JPEG inválido ou truncado.");
    }
    if (marker === 0xe1) {
      return true;
    }
    offset += 2 + segmentLength;
  }

  return false;
}

export function inspectPngMetadataChunks(bytes: Uint8Array): string[] {
  if (
    bytes.length < 8 ||
    !PNG_SIGNATURE.every((expected, idx) => bytes[idx] === expected)
  ) {
    throw new Error("Assinatura PNG inválida.");
  }

  const flagged: string[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) >>> 0) +
      (bytes[offset + 1] << 16) +
      (bytes[offset + 2] << 8) +
      bytes[offset + 3];
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );
    if (PNG_METADATA_CHUNKS.has(type.toLowerCase())) {
      flagged.push(type);
    }
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return flagged;
}

export function inspectWebpMetadataChunks(bytes: Uint8Array): string[] {
  if (
    bytes.length < 12 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    throw new Error("Assinatura WebP inválida.");
  }

  const flagged: string[] = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const chunkSize = (
      bytes[offset + 4] |
      (bytes[offset + 5] << 8) |
      (bytes[offset + 6] << 16) |
      (bytes[offset + 7] << 24)
    ) >>> 0;
    if (chunkId === "EXIF" || chunkId === "XMP ") {
      flagged.push(chunkId);
    }
    const totalChunkBytes = 8 + chunkSize + (chunkSize % 2);
    if (totalChunkBytes < 8 || totalChunkBytes > bytes.length - offset) {
      throw new Error("Chunk WebP inválido ou truncado.");
    }
    offset += totalChunkBytes;
  }

  return flagged;
}

export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error("Assinatura JPEG (SOI) inválida.");
  }

  const output: Uint8Array[] = [bytes.slice(0, 2)];
  let offset = 2;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      throw new Error("Marcador JPEG inválido antes dos dados de imagem.");
    }

    while (offset + 1 < bytes.length && bytes[offset + 1] === 0xff) {
      offset += 1;
    }
    if (offset + 1 >= bytes.length) {
      break;
    }

    const marker = bytes[offset + 1];

    // SOS (Start of Scan) or EOI: preserve remaining entropy stream untouched
    if (marker === 0xda || marker === 0xd9) {
      output.push(bytes.slice(offset));
      break;
    }

    // Standalone markers (RSTn, TEM, stuffed byte)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      output.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 4 > bytes.length) {
      throw new Error("Segmento JPEG truncado.");
    }

    const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const totalSegmentBytes = 2 + segmentLength;
    if (segmentLength < 2 || offset + totalSegmentBytes > bytes.length) {
      throw new Error("Segmento JPEG inválido ou truncado.");
    }

    // Strip APP1..APP15 (0xE1..0xEF) and COM (0xFE); keep APP0 (0xE0 / JFIF) and image tables
    const isMetadataMarker =
      (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;

    if (!isMetadataMarker) {
      output.push(bytes.slice(offset, offset + totalSegmentBytes));
    }

    offset += totalSegmentBytes;
  }

  return concatUint8Arrays(output);
}

export function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  if (
    bytes.length < 8 ||
    !PNG_SIGNATURE.every((expected, idx) => bytes[idx] === expected)
  ) {
    throw new Error("Assinatura PNG inválida.");
  }

  const output: Uint8Array[] = [bytes.slice(0, 8)];
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) >>> 0) +
      (bytes[offset + 1] << 16) +
      (bytes[offset + 2] << 8) +
      bytes[offset + 3];
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );
    const totalChunkSize = 12 + length;
    if (offset + totalChunkSize > bytes.length) {
      break;
    }

    if (!PNG_METADATA_CHUNKS.has(type.toLowerCase())) {
      output.push(bytes.slice(offset, offset + totalChunkSize));
    }

    offset += totalChunkSize;
    if (type === "IEND") {
      break;
    }
  }

  return concatUint8Arrays(output);
}

export function stripWebpMetadata(bytes: Uint8Array): Uint8Array {
  if (
    bytes.length < 12 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    throw new Error("Assinatura WebP inválida.");
  }

  const chunks: Uint8Array[] = [];
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const chunkSize = (
      bytes[offset + 4] |
      (bytes[offset + 5] << 8) |
      (bytes[offset + 6] << 16) |
      (bytes[offset + 7] << 24)
    ) >>> 0;
    const paddedSize = chunkSize + (chunkSize % 2);
    const totalChunkBytes = 8 + paddedSize;
    if (totalChunkBytes < 8 || totalChunkBytes > bytes.length - offset) {
      throw new Error("Chunk WebP inválido ou truncado.");
    }

    if (chunkId !== "EXIF" && chunkId !== "XMP ") {
      const slice = bytes.slice(offset, offset + totalChunkBytes);
      // Clear EXIF (bit 3) and XMP (bit 2) flags in VP8X extended header when present
      if (chunkId === "VP8X" && slice.length >= 12) {
        slice[8] = slice[8] & ~0x0c;
      }
      chunks.push(slice);
    }

    offset += totalChunkBytes;
  }

  const body = concatUint8Arrays(chunks);
  const totalLength = 12 + body.length;
  const result = new Uint8Array(totalLength);
  // "RIFF"
  result.set(bytes.slice(0, 4), 0);
  const riffSize = totalLength - 8;
  result[4] = riffSize & 0xff;
  result[5] = (riffSize >> 8) & 0xff;
  result[6] = (riffSize >> 16) & 0xff;
  result[7] = (riffSize >> 24) & 0xff;
  // "WEBP"
  result.set(bytes.slice(8, 12), 8);
  result.set(body, 12);
  return result;
}

export function stripBinaryImageMetadata(
  bytes: Uint8Array,
  mimeType: ArchiveAllowedImageMime,
): Uint8Array {
  if (mimeType === "image/jpeg") {
    return stripJpegMetadata(bytes);
  }
  if (mimeType === "image/png") {
    return stripPngMetadata(bytes);
  }
  return stripWebpMetadata(bytes);
}

function concatUint8Arrays(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const part of parts) {
    total += part.length;
  }
  const merged = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    merged.set(part, cursor);
    cursor += part.length;
  }
  return merged;
}

function replaceFileExtension(fileName: string, mimeType: ArchiveAllowedImageMime): string {
  const extByMime: Record<ArchiveAllowedImageMime, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };
  const nextExt = extByMime[mimeType];
  const dot = fileName.lastIndexOf(".");
  if (dot > 0) {
    return `${fileName.slice(0, dot)}${nextExt}`;
  }
  return `${fileName || "arquivo"}${nextExt}`;
}

async function reencodeImageViaCanvas(
  file: Blob,
  targetMime: ArchiveAllowedImageMime,
): Promise<{ bytes: Uint8Array; mimeType: ArchiveAllowedImageMime } | null> {
  if (typeof document === "undefined" || typeof HTMLCanvasElement === "undefined") {
    return null;
  }

  // Verifica suporte real a 2D canvas antes de tentar decodificar a imagem (evita travar em jsdom)
  const probeCanvas = document.createElement("canvas");
  const probeCtx = probeCanvas.getContext("2d");
  if (!probeCtx) {
    return null;
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource | null = null;

    if (typeof createImageBitmap === "function") {
      try {
        bitmap = await createImageBitmap(file, {
          imageOrientation: "from-image",
        });
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
      } catch {
        bitmap = null;
      }
    }

    if (!drawSource && typeof Image !== "undefined" && typeof URL.createObjectURL === "function") {
      objectUrl = URL.createObjectURL(file);
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        const timer = setTimeout(() => {
          reject(new Error("Tempo esgotado ao decodificar imagem no navegador."));
        }, 1500);
        img.onload = () => {
          clearTimeout(timer);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timer);
          reject(new Error("Falha ao decodificar imagem no navegador."));
        };
        img.src = objectUrl!;
      });
      sourceWidth = image.naturalWidth || image.width;
      sourceHeight = image.naturalHeight || image.height;
      drawSource = image;
    }

    if (!drawSource || sourceWidth <= 0 || sourceHeight <= 0) {
      return null;
    }

    const canvas = document.createElement("canvas");
    canvas.width = sourceWidth;
    canvas.height = sourceHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.drawImage(drawSource, 0, 0, sourceWidth, sourceHeight);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (result) => resolve(result),
        targetMime,
        targetMime === "image/png" ? undefined : 0.92,
      );
    });

    if (!blob) {
      return null;
    }

    const rawBytes = new Uint8Array(await blob.arrayBuffer());
    const detectedCanvasMime = detectMimeFromMagicBytes(rawBytes);
    const normalizedBlobMime = normalizeDeclaredMime(blob.type);

    const effectiveMime: ArchiveAllowedImageMime =
      detectedCanvasMime && detectedCanvasMime !== "application/pdf"
        ? detectedCanvasMime
        : ARCHIVE_ALLOWED_IMAGE_MIMES.includes(
              normalizedBlobMime as ArchiveAllowedImageMime,
            )
          ? (normalizedBlobMime as ArchiveAllowedImageMime)
          : targetMime;

    return {
      bytes: rawBytes,
      mimeType: effectiveMime,
    };
  } catch {
    return null;
  } finally {
    bitmap?.close();
    if (objectUrl && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export interface SanitizedImageResult {
  bytes: Uint8Array;
  mimeType: ArchiveAllowedImageMime;
  fileName: string;
  exifStripped: true;
  usedCanvasReencode: boolean;
}

export async function stripImageMetadata(
  file: Pick<File, "name" | "type" | "arrayBuffer"> & Partial<Blob>,
  bytesOverride?: Uint8Array,
): Promise<SanitizedImageResult> {
  const inputBytes = bytesOverride ?? new Uint8Array(await file.arrayBuffer());
  const detected = detectMimeFromMagicBytes(inputBytes);

  if (!detected || detected === "application/pdf") {
    throw new Error(
      "stripImageMetadata aceita apenas imagens válidas (JPEG, PNG ou WebP).",
    );
  }

  let effectiveMime: ArchiveAllowedImageMime = detected;
  let workingBytes = inputBytes;
  let usedCanvasReencode = false;

  if (typeof Blob !== "undefined") {
    const blobSource =
      file instanceof Blob
        ? file
        : new Blob([new Uint8Array(inputBytes)], { type: detected });
    const canvasResult = await reencodeImageViaCanvas(blobSource, detected);
    if (canvasResult) {
      workingBytes = canvasResult.bytes;
      effectiveMime = canvasResult.mimeType;
      usedCanvasReencode = true;
    }
  }

  const cleanBytes = stripBinaryImageMetadata(workingBytes, effectiveMime);

  return {
    bytes: cleanBytes,
    mimeType: effectiveMime,
    fileName: replaceFileExtension(file.name || "registro", effectiveMime),
    exifStripped: true,
    usedCanvasReencode,
  };
}
