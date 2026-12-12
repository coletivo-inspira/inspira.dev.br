import { describe, expect, it } from "vitest";
import {
  getArchiveEventSequence,
  getCatalogSnapshot,
  getInitiativeView,
  listArchiveRecords,
  listHistoryChapters,
  listInitiatives,
  resolveMedia,
} from "@/domain/catalog";
import { culturalEvents } from "./events";
import { hubConfig, pillars, projects, solutionsOffers } from "./hub";
import { impactMetrics } from "./impact";
import { mainNavLinks, secondaryNavLinks } from "./navigation";

describe("hub content registry", () => {
  it("keeps the four approved pillars", () => {
    expect(pillars.map((pillar) => pillar.id)).toEqual([
      "Tecnologia",
      "Cultura",
      "Saude",
      "Diversidade",
    ]);
  });

  it("keeps the approved hub highlights and HUDI destination", () => {
    const highlights = projects.filter((project) => project.featured);

    expect(highlights.map((project) => project.id)).toEqual([
      "canto-dos-passaros",
      "olhares",
      "hudi-pages",
    ]);
    expect(projects.find((project) => project.id === "hudi-pages")?.href).toBe(
      hubConfig.hudiPagesUrl,
    );
  });

  it("exposes the public nav required by INSP-001 and secondary routes", () => {
    expect(mainNavLinks).toEqual([
      { label: "Social", href: "/social/" },
      { label: "Tecnologia", href: "/tecnologia/" },
      { label: "Cultura", href: "/cultura/" },
      { label: "Manifesto", href: "/manifesto/" },
    ]);
    expect(secondaryNavLinks).toEqual([
      { label: "História", href: "/historia/" },
      { label: "Arquivo Vivo", href: "/arquivo-vivo/" },
      { label: "Projetos", href: "/projetos/" },
      { label: "Soluções", href: "/solucoes/" },
    ]);
  });

  it("keeps cultural agenda, impact metrics and solutions catalog consistent", () => {
    expect(culturalEvents.length).toBeGreaterThan(0);
    expect(solutionsOffers.length).toBe(3);
    expect(hubConfig.solucoesPath).toBe("/solucoes/");
    expect(impactMetrics.find((m) => m.label === "Iniciativas no hub")?.value).toBe(
      "23",
    );
  });
});

describe("domain catalog and epistemic integrity", () => {
  it("registers all 23 required initiatives with unique slugs and valid coverMediaId", () => {
    const snapshot = getCatalogSnapshot();
    expect(snapshot.initiatives).toHaveLength(23);

    const expectedSlugs = [
      "canto-dos-passaros",
      "olhares",
      "hudi-pages",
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
      "respira-e-inspira",
      "rede-inspireelas",
      "lino",
      "vitrine-inspira",
      "lino-b2b",
      "presenca-negocios-locais",
      "producao-cultural-eventos",
    ];

    const slugs = snapshot.initiatives.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(23);
    for (const slug of expectedSlugs) {
      expect(slugs).toContain(slug);
    }

    const archiveIds = new Set(snapshot.archive.map((item) => item.id));
    for (const item of snapshot.initiatives) {
      expect(archiveIds.has(item.coverMediaId)).toBe(true);
    }
  });

  it("enforces exact featuredOnHome invariant", () => {
    const featured = listInitiatives({ featuredOnHome: true });
    expect(featured.map((item) => item.slug)).toEqual([
      "canto-dos-passaros",
      "olhares",
      "hudi-pages",
    ]);
  });

  it("enforces historical accuracy and anti-fabrication constraints", () => {
    const tarore = getInitiativeView("tarore");
    expect(tarore?.initiative.status).toBe("A confirmar");
    expect(tarore?.initiative.status).not.toBe("Ativo");

    const festa = getInitiativeView("festa-inspira");
    expect(festa?.howItWorksLabel).toBe("Como funcionava");
    expect(festa?.initiative.epistemicNote).toMatch(/2016/);
    expect(festa?.initiative.epistemicNote).toMatch(/Sítio Água Santa/);
    expect(festa?.initiative.epistemicNote).toMatch(/confirma/i);
    expect(festa?.visibleSectionKeys).not.toContain("oQueConstruimos");

    const projeto2020 = getInitiativeView("projeto-inspira-2020");
    expect(projeto2020?.initiative.yearLabel).toMatch(/Dezembro de 2019/i);

    const carnaboia = getInitiativeView("carnaboia");
    expect(carnaboia?.howItWorksLabel).toBe("Como funciona");
    expect(carnaboia?.initiative.sections.comoFunciona).toMatch(/oficinas/i);
    expect(carnaboia?.initiative.sections.comoFunciona).toMatch(/bastidores/i);
    expect(carnaboia?.cover).not.toBeNull();
    const carnaboiaMedia = resolveMedia(carnaboia!.cover!.media);
    expect(carnaboiaMedia.kind).toBe("local");
    if (carnaboiaMedia.kind === "local") {
      expect(carnaboiaMedia.src).toBe("/image/image3.png");
      expect(carnaboiaMedia.preserveVintage).toBe(true);
    }

    const ligaJovem = getInitiativeView("desafio-liga-jovem");
    expect(ligaJovem?.howItWorksLabel).toBe("Como funcionava");
    expect(ligaJovem?.initiative.yearLabel).toBe("Agosto de 2024");
    const ligaText = JSON.stringify(ligaJovem?.initiative).toLowerCase();
    expect(ligaText).not.toMatch(/campe|pódio|podio|1º lugar|vencedor|medalha/);

    const cinema = getInitiativeView("cinema-e-sessoes-de-filmes");
    expect(cinema?.initiative.epistemicNote).toMatch(/nome oficial/i);
  });

  it("lists 7 ordered history chapters with valid references", () => {
    const chapters = listHistoryChapters();
    expect(chapters).toHaveLength(7);
    expect(chapters.map((c) => c.anchorId)).toEqual([
      "capitulo-01",
      "capitulo-02",
      "capitulo-03",
      "capitulo-04",
      "capitulo-05",
      "capitulo-06",
      "capitulo-07",
    ]);

    const snapshot = getCatalogSnapshot();
    const initiativeSlugs = new Set(snapshot.initiatives.map((i) => i.slug));
    const archiveIds = new Set(snapshot.archive.map((a) => a.id));

    for (const chapter of chapters) {
      for (const slug of chapter.initiativeSlugs) {
        expect(initiativeSlugs.has(slug)).toBe(true);
      }
      for (const id of chapter.archiveIds) {
        expect(archiveIds.has(id)).toBe(true);
      }
    }
  });

  it("sorts archive year facets descending with 'Ano a confirmar' last and resolves event sequences", () => {
    const result = listArchiveRecords();
    expect(result.items.length).toBeGreaterThanOrEqual(15);
    expect(result.facets.years.at(-1)).toBe("Ano a confirmar");
    expect(result.facets.years).toEqual(["2024", "2019", "2016", "Ano a confirmar"]);

    const sequence = getArchiveEventSequence("arq-festa-ingresso");
    expect(sequence).not.toBeNull();
    expect(sequence?.items.map((i) => i.id)).toEqual([
      "arq-festa-playlist",
      "arq-festa-ingresso",
      "arq-encontro-bonito-cultura",
    ]);
    expect(sequence?.currentIndex).toBe(1);
    expect(sequence?.prevId).toBe("arq-festa-playlist");
    expect(sequence?.nextId).toBe("arq-encontro-bonito-cultura");
  });

  it("resolves all archive media safely and blocks ephemeral Google Photos URLs", () => {
    const { items } = listArchiveRecords();
    for (const item of items) {
      expect(() => resolveMedia(item.media)).not.toThrow();
    }

    expect(
      resolveMedia({
        type: "local",
        src: "/image/video-demo.mp4",
        width: 1280,
        height: 720,
        mediaType: "video",
        posterSrc: "/image/image1.png",
        preserveVintage: true,
      }),
    ).toEqual({
      kind: "local",
      src: "/image/video-demo.mp4",
      width: 1280,
      height: 720,
      mediaType: "video",
      posterSrc: "/image/image1.png",
      preserveVintage: true,
    });

    expect(() =>
      resolveMedia({
        type: "external-curated",
        provider: "cdn-permanente",
        stableId: "https://lh3.googleusercontent.com/pw/temporary-token",
        mediaType: "image",
        width: 800,
        height: 600,
      }),
    ).toThrow(/Google Photos/i);
  });
});
