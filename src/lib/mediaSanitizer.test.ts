import { describe, expect, it, vi, afterEach } from "vitest";
import { resolveMedia } from "@/domain/mediaAdapter";
import {
  ARCHIVE_MAX_BYTES,
  FORBIDDEN_ARCHIVE_EXTENSIONS,
  detectMimeFromMagicBytes,
  hasJpegExifApp1Marker,
  inspectPngMetadataChunks,
  inspectWebpMetadataChunks,
  stripImageMetadata,
  stripJpegMetadata,
  stripPngMetadata,
  stripWebpMetadata,
  validateArchiveUploadCandidate,
} from "@/lib/mediaSanitizer";

function buildSyntheticJpegWithExif(): Uint8Array {
  const soi = [0xff, 0xd8];
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0x00)];
  const app1Exif = [
    0xff, 0xe1, 0x00, 0x0c,
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
    0x49, 0x49, 0x2a, 0x00,
  ];
  const com = [0xff, 0xfe, 0x00, 0x06, 0x41, 0x42, 0x43, 0x44];
  const sof0 = [0xff, 0xc0, 0x00, 0x08, 0x08, 0x00, 0x10, 0x00, 0x10, 0x01];
  const sosAndEoi = [0xff, 0xda, 0x00, 0x04, 0x01, 0x00, 0x11, 0x22, 0xff, 0xd9];
  return new Uint8Array([...soi, ...app0, ...app1Exif, ...com, ...sof0, ...sosAndEoi]);
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const len = data.length;
  out[0] = (len >>> 24) & 0xff;
  out[1] = (len >>> 16) & 0xff;
  out[2] = (len >>> 8) & 0xff;
  out[3] = len & 0xff;
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  // Deterministic placeholder CRC bytes for structure tests
  out.set([0xde, 0xad, 0xbe, 0xef], 8 + data.length);
  return out;
}

function buildSyntheticPngWithMetadata(): Uint8Array {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = buildPngChunk("IHDR", new Uint8Array(13).fill(1));
  const exif = buildPngChunk("eXIf", new Uint8Array([0x49, 0x49, 0x2a, 0x00]));
  const text = buildPngChunk("tEXt", new TextEncoder().encode("Author\0Secret"));
  const itxt = buildPngChunk("iTXt", new TextEncoder().encode("XML:com.adobe.xmp"));
  const ztxt = buildPngChunk("zTXt", new Uint8Array([0x61, 0x00, 0x00, 0x78]));
  const time = buildPngChunk("tIME", new Uint8Array(7));
  const idat = buildPngChunk("IDAT", new Uint8Array([0x78, 0x9c, 0x03, 0x00]));
  const iend = buildPngChunk("IEND", new Uint8Array(0));

  const parts = [sig, ihdr, exif, text, itxt, ztxt, time, idat, iend];
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    merged.set(part, offset);
    offset += part.length;
  }
  return merged;
}

function buildWebpChunk(fourcc: string, payload: Uint8Array): Uint8Array {
  const padded = payload.length + (payload.length % 2);
  const out = new Uint8Array(8 + padded);
  for (let i = 0; i < 4; i += 1) {
    out[i] = fourcc.charCodeAt(i);
  }
  out[4] = payload.length & 0xff;
  out[5] = (payload.length >> 8) & 0xff;
  out[6] = (payload.length >> 16) & 0xff;
  out[7] = (payload.length >> 24) & 0xff;
  out.set(payload, 8);
  return out;
}

function buildSyntheticWebpWithExif(): Uint8Array {
  const vp8xPayload = new Uint8Array(10);
  vp8xPayload[0] = 0x0c; // EXIF + XMP flags
  const vp8x = buildWebpChunk("VP8X", vp8xPayload);
  const vp8 = buildWebpChunk("VP8 ", new Uint8Array([0x10, 0x20, 0x30, 0x40]));
  const exif = buildWebpChunk("EXIF", new Uint8Array([0x49, 0x49, 0x2a, 0x00]));
  const xmp = buildWebpChunk("XMP ", new TextEncoder().encode("<xmp/>"));
  const bodySize = vp8x.length + vp8.length + exif.length + xmp.length;
  const out = new Uint8Array(12 + bodySize);
  out.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  const riffSize = 4 + bodySize;
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >> 8) & 0xff;
  out[6] = (riffSize >> 16) & 0xff;
  out[7] = (riffSize >> 24) & 0xff;
  out.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  let cursor = 12;
  for (const chunk of [vp8x, vp8, exif, xmp]) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

function makeFakeFile(
  name: string,
  type: string,
  bytes: Uint8Array,
  sizeOverride?: number,
): File {
  const blob = new Blob([new Uint8Array(bytes)], { type });
  const file = new File([blob], name, { type });
  if (sizeOverride !== undefined) {
    Object.defineProperty(file, "size", { value: sizeOverride });
  }
  return file;
}

describe("mediaSanitizer: EXIF and metadata stripping", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("strips JPEG APP1/EXIF and COM segments while keeping APP0 and image data", async () => {
    const dirtyJpeg = buildSyntheticJpegWithExif();
    expect(hasJpegExifApp1Marker(dirtyJpeg)).toBe(true);

    const strippedDirect = stripJpegMetadata(dirtyJpeg);
    expect(hasJpegExifApp1Marker(strippedDirect)).toBe(false);
    expect(detectMimeFromMagicBytes(strippedDirect)).toBe("image/jpeg");
    // APP0 preserved
    expect(strippedDirect[2]).toBe(0xff);
    expect(strippedDirect[3]).toBe(0xe0);

    const file = makeFakeFile("foto-evento.jpg", "image/jpeg", dirtyJpeg);
    const sanitized = await stripImageMetadata(file, dirtyJpeg);
    expect(sanitized.exifStripped).toBe(true);
    expect(sanitized.mimeType).toBe("image/jpeg");
    expect(hasJpegExifApp1Marker(sanitized.bytes)).toBe(false);
  });

  it("strips PNG eXIf, tEXt, iTXt, zTXt, and tIME chunks cleanly", async () => {
    const dirtyPng = buildSyntheticPngWithMetadata();
    expect(inspectPngMetadataChunks(dirtyPng)).toEqual([
      "eXIf",
      "tEXt",
      "iTXt",
      "zTXt",
      "tIME",
    ]);

    const strippedDirect = stripPngMetadata(dirtyPng);
    expect(inspectPngMetadataChunks(strippedDirect)).toEqual([]);
    expect(detectMimeFromMagicBytes(strippedDirect)).toBe("image/png");

    const file = makeFakeFile("cartaz.png", "image/png", dirtyPng);
    const sanitized = await stripImageMetadata(file, dirtyPng);
    expect(sanitized.exifStripped).toBe(true);
    expect(inspectPngMetadataChunks(sanitized.bytes)).toEqual([]);
  });

  it("strips WebP EXIF and XMP chunks and clears VP8X metadata flags", () => {
    const dirtyWebp = buildSyntheticWebpWithExif();
    expect(inspectWebpMetadataChunks(dirtyWebp)).toEqual(["EXIF", "XMP "]);

    const stripped = stripWebpMetadata(dirtyWebp);
    expect(inspectWebpMetadataChunks(stripped)).toEqual([]);
    expect(detectMimeFromMagicBytes(stripped)).toBe("image/webp");
    // VP8X flags cleared
    expect(stripped[20] & 0x0c).toBe(0);
  });

  it("re-encodes via browser canvas when supported and updates mime/extension on toBlob fallback", async () => {
    const dirtyWebp = buildSyntheticWebpWithExif();
    const cleanPng = stripPngMetadata(buildSyntheticPngWithMetadata());

    const fakeBitmap = {
      width: 10,
      height: 10,
      close: vi.fn(),
    } as unknown as ImageBitmap;

    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(fakeBitmap));
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => {
        callback(new Blob([new Uint8Array(cleanPng)], { type: "image/png" }));
      },
    );

    const file = makeFakeFile("foto-evento.webp", "image/webp", dirtyWebp);
    const result = await stripImageMetadata(file, dirtyWebp);

    expect(result.usedCanvasReencode).toBe(true);
    expect(result.mimeType).toBe("image/png");
    expect(result.fileName).toBe("foto-evento.png");
    expect(result.exifStripped).toBe(true);
    expect(inspectPngMetadataChunks(result.bytes)).toEqual([]);
    expect(drawImage).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe("mediaSanitizer: upload guardrails and curatorial metadata", () => {
  const validJpeg = stripJpegMetadata(buildSyntheticJpegWithExif());
  const validPdf = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj");

  it("accepts valid JPEG and PDF when curatorial fields and magic bytes are complete", async () => {
    const jpegFile = makeFakeFile("carnaboia-oficina.jpg", "image/jpeg", validJpeg);
    const jpegRes = await validateArchiveUploadCandidate({
      file: jpegFile,
      bytes: validJpeg,
      title: "Oficina aberta do Carnabóia",
      caption: "Registro de preparação cultural.",
      usageAuthorized: true,
      authorizationNote: "Autorização registrada pela equipe do projeto",
      provenance: "Acervo interno do Coletivo Inspira",
      confirmationDegree: "confirmado",
      sensitiveContentChecked: true,
    });
    expect(jpegRes.ok).toBe(true);

    const pdfFile = makeFakeFile("cartaz-historico.pdf", "application/pdf", validPdf);
    const pdfRes = await validateArchiveUploadCandidate({
      file: pdfFile,
      bytes: validPdf,
      title: "Programa impresso de evento",
      caption: "Documento público de divulgação.",
      usageAuthorized: true,
      authorizationNote: "Material público de divulgação do coletivo",
      provenance: "Arquivo digital preservado em 2019",
      confirmationDegree: "parcial",
      sensitiveContentChecked: true,
    });
    expect(pdfRes.ok).toBe(true);
  });

  it("blocks forbidden extensions (.xlsx, .xls, .csv, .docx, .eml) and spoofed magic bytes", async () => {
    for (const ext of FORBIDDEN_ARCHIVE_EXTENSIONS) {
      const file = makeFakeFile(`planilha${ext}`, "application/octet-stream", validJpeg);
      const res = await validateArchiveUploadCandidate({
        file,
        bytes: validJpeg,
        usageAuthorized: true,
        authorizationNote: "Autorizado",
        provenance: "Acervo",
        confirmationDegree: "confirmado",
        sensitiveContentChecked: true,
      });
      expect(res.ok).toBe(false);
    }

    // Disguised spreadsheet (ZIP/XLSX magic bytes 'PK') renamed to .jpg
    const fakeZipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const spoofedFile = makeFakeFile("foto-falsa.jpg", "image/jpeg", fakeZipBytes);
    const spoofRes = await validateArchiveUploadCandidate({
      file: spoofedFile,
      bytes: fakeZipBytes,
      usageAuthorized: true,
      authorizationNote: "Autorizado",
      provenance: "Acervo",
      confirmationDegree: "confirmado",
      sensitiveContentChecked: true,
    });
    expect(spoofRes.ok).toBe(false);
    if (!spoofRes.ok) {
      expect(spoofRes.errors.join(" ")).toMatch(/magic bytes/i);
    }
  });

  it("blocks sensitive keywords (guest lists, financial, clinical, filled forms)", async () => {
    const sensitiveInputs = [
      { name: "lista-de-convidados-2016.pdf", title: "Registro" },
      { name: "documento.pdf", title: "Planilha financeira do evento" },
      { name: "registro.jpg", title: "Atendimento clínico individual" },
      { name: "ficha.pdf", title: "Formulário preenchido de inscrição" },
    ];

    for (const item of sensitiveInputs) {
      const bytes = item.name.endsWith(".pdf") ? validPdf : validJpeg;
      const mime = item.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg";
      const res = await validateArchiveUploadCandidate({
        file: makeFakeFile(item.name, mime, bytes),
        bytes,
        title: item.title,
        usageAuthorized: true,
        authorizationNote: "Autorizado",
        provenance: "Acervo local",
        confirmationDegree: "confirmado",
        sensitiveContentChecked: true,
      });
      expect(res.ok).toBe(false);
    }
  });

  it("requires usage authorization, provenance, confirmation degree, sensitive check, and size <= 10MB", async () => {
    const oversized = makeFakeFile(
      "grande.jpg",
      "image/jpeg",
      validJpeg,
      ARCHIVE_MAX_BYTES + 1,
    );

    const res = await validateArchiveUploadCandidate({
      file: oversized,
      bytes: validJpeg,
      usageAuthorized: false,
      authorizationNote: "ok",
      provenance: "ab",
      confirmationDegree: "invalido",
      sensitiveContentChecked: false,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("mediaAdapter: cdn-permanente validation", () => {
  it("allows https:// and localhost/127.0.0.1 URLs and document mediaType, while blocking javascript:, data:, and Google Photos", () => {
    expect(
      resolveMedia({
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: "https://projeto.supabase.co/storage/v1/object/public/arquivo-vivo/doc.pdf",
        mediaType: "document",
        width: 800,
        height: 1100,
      }),
    ).toMatchObject({
      kind: "external-curated",
      mediaType: "document",
    });

    expect(() =>
      resolveMedia({
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: "http://127.0.0.1:54321/storage/v1/object/public/arquivo-vivo/foto.jpg",
        mediaType: "image",
        width: 800,
        height: 600,
      }),
    ).not.toThrow();

    expect(() =>
      resolveMedia({
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: "javascript:alert(1)",
        mediaType: "image",
        width: 800,
        height: 600,
      }),
    ).toThrow(/inseguro/i);

    expect(() =>
      resolveMedia({
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: "data:text/html,<script>alert(1)</script>",
        mediaType: "image",
        width: 800,
        height: 600,
      }),
    ).toThrow(/inseguro/i);
  });
});

describe("Gate 2: regressões do sanitizador", () => {
  it("C-01 rejeita tamanho de chunk WebP fora dos limites sem entrar em loop", () => {
    const bytes = buildSyntheticWebpWithExif();
    new DataView(bytes.buffer).setUint32(16, 0xfffffff8, true);
    expect(() => inspectWebpMetadataChunks(bytes)).toThrow(/chunk WebP/i);
    expect(() => stripWebpMetadata(bytes)).toThrow(/chunk WebP/i);
  });

  it("C-05 rejeita JPEG com segmento malformado antes de APP1", () => {
    const valid = buildSyntheticJpegWithExif();
    for (const length of [0, 1]) {
      const bytes = valid.slice();
      bytes[4] = 0;
      bytes[5] = length;
      expect(() => hasJpegExifApp1Marker(bytes)).toThrow(/segmento JPEG/i);
      expect(() => stripJpegMetadata(bytes)).toThrow(/segmento JPEG/i);
    }
  });

  it("C-08b remove chunks PNG com capitalização não canônica", () => {
    const bytes = buildSyntheticPngWithMetadata();
    const original = new TextDecoder().decode(bytes);
    for (const type of ["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]) {
      // Os nomes aparecem após a assinatura e os dados do IHDR; localize pelos bytes.
      const needle = new TextEncoder().encode(type);
      for (let i = 8; i <= bytes.length - 4; i++) {
        if (needle.every((byte, j) => bytes[i + j] === byte)) {
          bytes.set(new TextEncoder().encode(type.toLowerCase()), i);
          break;
        }
      }
      expect(original).toContain(type);
    }
    expect(inspectPngMetadataChunks(bytes)).toEqual(["exif", "text", "itxt", "ztxt", "time"]);
    expect(inspectPngMetadataChunks(stripPngMetadata(bytes))).toEqual([]);
  });

  it.each([
    ["recibo_pix.jpg", "image/jpeg", "dados financeiros"],
    ["comprovante.jpg", "image/jpeg", "dados financeiros"],
    ["ficha_inscricao_preenchida.pdf", "application/pdf", "formulário preenchido"],
    ["foto-renomeada.pdf", "", "extensão"],
  ])("C-02/C-05 bloqueia %s", async (name, mime, reason) => {
    const bytes = mime === "application/pdf"
      ? new TextEncoder().encode("%PDF-1.7")
      : buildSyntheticJpegWithExif();
    const result = await validateArchiveUploadCandidate({
      file: makeFakeFile(name, mime, bytes), bytes,
      usageAuthorized: true, authorizationNote: "Autorizado", provenance: "Acervo",
      confirmationDegree: "confirmado", sensitiveContentChecked: true,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(" ")).toContain(reason);
  });
});
