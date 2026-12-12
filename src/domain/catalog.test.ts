import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { archiveItems } from "@/data/archive";
import { historyChapters } from "@/data/chapters";
import { culturalEvents } from "@/data/events";
import { projects as hubProjects } from "@/data/hub";
import { initiatives } from "@/data/initiatives";
import {
  getArchiveEventSequence,
  getCatalogSnapshot,
  getInitiativeView,
  listArchiveRecords,
  listHistoryChapters,
  listInitiatives,
  resolveMedia,
} from "@/domain/catalog";

const EXPECTED_SLUGS = [
  "festa-inspira",
  "projeto-inspira-2020",
  "carnaboia",
  "tarore",
  "coletivo-cuida",
  "yoga-em-bonito",
  "mulheres-viajantes",
  "cinema-e-sessoes-de-filmes",
  "passeios-e-experiencias-em-bonito",
  "desafio-liga-jovem",
  "meu-bloquinho",
  "desapego",
  "guavira-photo",
  "olhares",
  "canto-dos-passaros",
  "respira-e-inspira",
  "rede-inspireelas",
  "hudi-pages",
  "lino",
  "vitrine-inspira",
  "lino-b2b",
  "presenca-negocios-locais",
  "producao-cultural-eventos",
] as const;

const PUBLIC_DIR = path.resolve(__dirname, "../../public");

function walkFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function inspectPngMetadataChunks(buffer: Buffer): string[] {
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.subarray(0, 8).compare(pngSignature) !== 0) {
    throw new Error("Invalid PNG signature");
  }
  const flaggedChunks: string[] = [];
  const sensitiveTypes = new Set(["eXIf", "tEXt", "iTXt", "zTXt"]);
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    if (sensitiveTypes.has(type)) {
      flaggedChunks.push(type);
    }
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return flaggedChunks;
}

function hasJpegExifApp1Marker(buffer: Buffer): boolean {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error("Invalid JPEG SOI");
  }
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (marker === 0xe1) {
      return true;
    }
    offset += 2 + segmentLength;
  }
  return false;
}

describe("catalog acceptance: complete inventory", () => {
  it("contains all 23 expected initiatives with unique slugs and valid cross-references", () => {
    const snapshot = getCatalogSnapshot();
    expect(snapshot.initiatives).toHaveLength(23);
    expect(initiatives).toHaveLength(23);

    const slugSet = new Set(snapshot.initiatives.map((item) => item.slug));
    expect(slugSet.size).toBe(23);

    for (const expectedSlug of EXPECTED_SLUGS) {
      expect(slugSet.has(expectedSlug)).toBe(true);
    }

    const archiveIds = new Set(snapshot.archive.map((item) => item.id));
    const chapterNums = new Set(snapshot.chapters.map((chapter) => chapter.number));

    for (const item of snapshot.initiatives) {
      expect(archiveIds.has(item.coverMediaId)).toBe(true);
      for (const rel of item.relatedSlugs ?? []) {
        expect(rel).not.toBe(item.slug);
        expect(slugSet.has(rel)).toBe(true);
      }
      for (const chapterNumber of item.chapterNumbers ?? []) {
        expect(chapterNums.has(chapterNumber)).toBe(true);
      }
    }
  });
});

describe("catalog acceptance: data centralization", () => {
  it("traces hub.projects, events.culturalEvents, initiatives, chapters, and archive to the central catalog", () => {
    const initiativeBySlug = new Map(initiatives.map((i) => [i.slug, i] as const));
    const archiveById = new Map(archiveItems.map((a) => [a.id, a] as const));
    const chapterNumbers = new Set(historyChapters.map((c) => c.number));

    // hub.projects traces cleanly to initiatives
    expect(hubProjects.length).toBeGreaterThan(0);
    for (const project of hubProjects) {
      expect(project.slug).toBeDefined();
      const source = initiativeBySlug.get(project.slug ?? project.id);
      expect(source).toBeDefined();
      expect(project.title).toBe(source!.title);
      expect(project.description).toBe(source!.summary);
      expect(project.status).toBe(source!.status);
      expect(project.location).toBe(source!.territory);
      expect(project.featured).toBe(source!.featuredOnHome);
    }

    // events.culturalEvents traces cleanly to Cultura initiatives
    expect(culturalEvents.length).toBeGreaterThan(0);
    for (const event of culturalEvents) {
      const source = initiativeBySlug.get(event.id);
      expect(source).toBeDefined();
      expect(source!.pillar).toBe("Cultura");
      expect(event.href).toBe(`/projetos/${source!.slug}/`);
      expect(event.location).toBe(source!.territory);
      expect(event.description).toBe(source!.summary);
    }

    // chapters trace cleanly to initiatives and archive
    const orderedChapters = listHistoryChapters();
    expect(orderedChapters).toHaveLength(7);
    expect(orderedChapters.map((c) => c.anchorId)).toEqual([
      "capitulo-01",
      "capitulo-02",
      "capitulo-03",
      "capitulo-04",
      "capitulo-05",
      "capitulo-06",
      "capitulo-07",
    ]);
    for (const chapter of orderedChapters) {
      for (const slug of chapter.initiativeSlugs) {
        expect(initiativeBySlug.has(slug)).toBe(true);
      }
      for (const id of chapter.archiveIds) {
        expect(archiveById.has(id)).toBe(true);
      }
    }

    // archive items trace cleanly to initiatives and chapters
    for (const record of archiveItems) {
      expect(initiativeBySlug.has(record.projectSlug)).toBe(true);
      if (record.chapterNumber !== undefined) {
        expect(chapterNumbers.has(record.chapterNumber)).toBe(true);
      }
    }

    // featuredOnHome invariant
    const featuredSlugs = listInitiatives({ featuredOnHome: true }).map((i) => i.slug);
    expect(featuredSlugs).toEqual(["canto-dos-passaros", "olhares", "hudi-pages"]);
    expect(hubProjects.filter((p) => p.featured).map((p) => p.slug)).toEqual([
      "canto-dos-passaros",
      "olhares",
      "hudi-pages",
    ]);
  });
});

describe("catalog acceptance: epistemic & historical compliance", () => {
  it("keeps tarore as 'A confirmar' and never 'Ativo'", () => {
    const view = getInitiativeView("tarore");
    expect(view).not.toBeNull();
    expect(view!.initiative.status).toBe("A confirmar");
    expect(view!.initiative.status).not.toBe("Ativo");
    expect(view!.initiative.epistemic).toBe("hipotese-historica");
  });

  it("keeps desafio-liga-jovem grounded in August 2024 with zero award/placement claims", () => {
    const view = getInitiativeView("desafio-liga-jovem");
    expect(view).not.toBeNull();
    const serialized = JSON.stringify(view).toLowerCase();
    expect(serialized).toMatch(/agosto de 2024/);
    expect(serialized).not.toMatch(
      /pr[êe]mio|premia[çc][ãa]o|campe[ãa]o|1[ºo]\s*lugar|p[óo]dio|vencedor/,
    );
  });

  it("keeps festa-inspira aligned with playlist 05/07/2016, ingresso 16/07 22h Sítio Água Santa, and unconfirmed year", () => {
    const view = getInitiativeView("festa-inspira");
    expect(view).not.toBeNull();
    const text = JSON.stringify(view);
    expect(text).toContain("INSPIRA - BONITO MS");
    expect(text).toMatch(/5 de julho de 2016/);
    expect(text).toContain("16/07");
    expect(text).toContain("22h");
    expect(text).toContain("Sítio Água Santa");
    expect(text).toMatch(/ano/i);
    expect(text).toMatch(/confirma/i);
  });

  it("keeps coletivo-cuida purely institutional with no clinical/personal data or presumed prior historical links", () => {
    const view = getInitiativeView("coletivo-cuida");
    expect(view).not.toBeNull();
    const text = JSON.stringify(view).toLowerCase();
    expect(text).toMatch(/institucional/);
    expect(text).toMatch(/sem dados pessoais|sem exposição de dados/);
    expect(text).not.toMatch(/paciente|prontu[áa]rio|diagn[óo]stico|cpf|telefone|cl[íi]nico\s+de/);
    expect(text).not.toMatch(/continuidade de|herdeir[oa] de/);
  });

  it("keeps yoga-em-bonito separate from Respira & Inspira and mulheres-viajantes separate from Rede InspireELAS", () => {
    const yoga = getInitiativeView("yoga-em-bonito");
    const respira = getInitiativeView("respira-e-inspira");
    expect(yoga).not.toBeNull();
    expect(respira).not.toBeNull();
    expect(yoga!.initiative.relatedSlugs ?? []).not.toContain("respira-e-inspira");
    expect(respira!.initiative.relatedSlugs ?? []).not.toContain("yoga-em-bonito");
    expect(yoga!.initiative.epistemicNote).toMatch(/Não há evidência de vínculo/i);
    expect(respira!.initiative.epistemicNote).toMatch(/sem vínculo histórico presumido/i);

    const mulheres = getInitiativeView("mulheres-viajantes");
    const elas = getInitiativeView("rede-inspireelas");
    expect(mulheres).not.toBeNull();
    expect(elas).not.toBeNull();
    expect(mulheres!.initiative.relatedSlugs ?? []).not.toContain("rede-inspireelas");
    expect(elas!.initiative.relatedSlugs ?? []).not.toContain("mulheres-viajantes");
    expect(mulheres!.initiative.epistemicNote).toMatch(/não se presume continuidade/i);
    expect(elas!.initiative.epistemicNote).toMatch(/sem presumir relação histórica/i);
  });

  it("keeps cinema-e-sessoes-de-filmes explicit that no official name is confirmed", () => {
    const cinema = getInitiativeView("cinema-e-sessoes-de-filmes");
    expect(cinema).not.toBeNull();
    const text = JSON.stringify(cinema).toLowerCase();
    expect(text).toMatch(/não há nome oficial confirmado|sem um nome oficial.*confirmado|sem nome oficial confirmado/);
  });

  it("omits empty/whitespace sections in getInitiativeView, formats howItWorksLabel, and resolves event sequences strictly within eventGroupId", () => {
    for (const record of initiatives) {
      const view = getInitiativeView(record.slug);
      expect(view).not.toBeNull();

      for (const key of view!.visibleSectionKeys) {
        const value = view!.initiative.sections[key];
        if (typeof value === "string") {
          expect(value.trim().length).toBeGreaterThan(0);
        } else {
          expect(Array.isArray(value)).toBe(true);
          expect(value!.some((entry) => entry.trim().length > 0)).toBe(true);
        }
      }

      if (record.status === "Histórico" || record.status === "Concluído") {
        expect(view!.howItWorksLabel).toBe("Como funcionava");
      } else {
        expect(view!.howItWorksLabel).toBe("Como funciona");
      }
    }

    // Specific spot checks for omitted optional sections
    const tarore = getInitiativeView("tarore");
    expect(tarore!.visibleSectionKeys).toEqual([
      "oQueE",
      "situacaoAtual",
      "proximosPassos",
    ]);

    // Multi-item event sequence strictly scoped to eventGroupId
    const festaSeq = getArchiveEventSequence("arq-festa-ingresso");
    expect(festaSeq).not.toBeNull();
    expect(festaSeq!.items.length).toBe(3);
    expect(festaSeq!.items.every((item) => item.eventGroupId === "festa-inspira-acervo")).toBe(
      true,
    );
    expect(festaSeq!.prevId).toBe("arq-festa-playlist");
    expect(festaSeq!.nextId).toBe("arq-encontro-bonito-cultura");

    const carnaboiaSeq = getArchiveEventSequence("arq-carnaboia-oficinas");
    expect(carnaboiaSeq).not.toBeNull();
    expect(carnaboiaSeq!.items.length).toBe(2);
    expect(
      carnaboiaSeq!.items.every((item) => item.eventGroupId === "carnaboia-oficinas"),
    ).toBe(true);
    expect(carnaboiaSeq!.prevId).toBeNull();
    expect(carnaboiaSeq!.nextId).toBe("arq-carnaboia-planejamento");

    expect(getArchiveEventSequence("inexistente")).toBeNull();
  });
});

describe("media & privacy / EXIF gate", () => {
  it("contains zero sensitive document extensions in public/", () => {
    const forbiddenExts = new Set([".xlsx", ".xls", ".csv", ".pdf", ".docx", ".eml"]);
    const files = walkFiles(PUBLIC_DIR);
    const violations = files.filter((filePath) =>
      forbiddenExts.has(path.extname(filePath).toLowerCase()),
    );
    expect(violations).toEqual([]);
  });

  it("ensures all PNGs and JPEGs in public/ are stripped of EXIF and text metadata chunks", () => {
    const files = walkFiles(PUBLIC_DIR);

    const pngFiles = files.filter((f) => path.extname(f).toLowerCase() === ".png");
    expect(pngFiles.length).toBeGreaterThan(0);
    for (const pngFile of pngFiles) {
      const buffer = fs.readFileSync(pngFile);
      const flagged = inspectPngMetadataChunks(buffer);
      expect(flagged, `Metadata chunks found in ${pngFile}`).toEqual([]);
    }

    const jpegFiles = files.filter((f) => {
      const ext = path.extname(f).toLowerCase();
      return ext === ".jpg" || ext === ".jpeg";
    });
    for (const jpegFile of jpegFiles) {
      const buffer = fs.readFileSync(jpegFile);
      expect(hasJpegExifApp1Marker(buffer), `APP1/EXIF marker found in ${jpegFile}`).toBe(
        false,
      );
    }
  });

  it("ensures every local archive media asset exists on disk and resolveMedia blocks ephemeral Google Photos URLs", () => {
    for (const item of archiveItems) {
      if (item.media.type === "local") {
        const assetPath = path.join(PUBLIC_DIR, item.media.src.replace(/^\//, ""));
        expect(fs.existsSync(assetPath), `Missing local asset ${assetPath}`).toBe(true);
        if (item.media.posterSrc) {
          const posterPath = path.join(
            PUBLIC_DIR,
            item.media.posterSrc.replace(/^\//, ""),
          );
          expect(fs.existsSync(posterPath), `Missing poster ${posterPath}`).toBe(true);
        }
      }
      expect(() => resolveMedia(item.media)).not.toThrow();
    }

    const blockedUrls = [
      "https://lh3.googleusercontent.com/pw/AB1234567890",
      "https://photos.google.com/share/AF1QipExample",
      "https://photos.app.goo.gl/abc123XYZ",
    ];

    for (const url of blockedUrls) {
      expect(() =>
        resolveMedia({
          type: "local",
          src: url,
          width: 800,
          height: 600,
        }),
      ).toThrow(/Google Photos/i);

      expect(() =>
        resolveMedia({
          type: "external-curated",
          provider: "cdn-permanente",
          stableId: url,
          mediaType: "image",
          width: 800,
          height: 600,
        }),
      ).toThrow(/Google Photos/i);

      expect(() =>
        resolveMedia({
          type: "external-curated",
          provider: "google-drive-curated",
          stableId: "valid-id",
          fallbackSrc: url,
          mediaType: "image",
          width: 800,
          height: 600,
        }),
      ).toThrow(/Google Photos/i);
    }
  });
});
