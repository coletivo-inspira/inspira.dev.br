import type { CulturalEvent } from "@/data/events";
import type { ImpactMetric } from "@/data/impact";
import { initiatives as staticInitiatives } from "@/data/initiatives";
import { getCatalogSnapshot } from "@/domain/catalog";
import { sanitizePublicHref } from "@/domain/mediaAdapter";
import type {
  ArchiveCategory,
  ArchiveEventSequence,
  ArchiveFilters,
  ArchiveItem,
  ArchiveRecordsResult,
  CatalogSnapshot,
  HistoryChapter,
  InitiativeFilters,
  InitiativeRecord,
  InitiativeSections,
  InitiativeView,
  Territory,
} from "@/domain/types";
import type { Project } from "@/types/project";

const STATIC_INITIATIVE_SLUGS = new Set(
  staticInitiatives.map((initiative) => initiative.slug),
);

const HOME_SHOWCASE_SLUGS = new Set([
  "canto-dos-passaros",
  "olhares",
  "hudi-pages",
  "carnaboia",
  "meu-bloquinho",
  "coletivo-cuida",
]);

const AGENDA_SLUGS = new Set(["carnaboia", "meu-bloquinho", "olhares"]);

const ORDERED_SECTION_KEYS: ReadonlyArray<keyof InitiativeSections> = [
  "oQueE",
  "porQueNasceu",
  "comoFunciona",
  "oQueConstruimos",
  "comoAconteceu",
  "oQueAprendemos",
  "situacaoAtual",
  "proximosPassos",
];

function isSectionValueVisible(value: string | string[] | undefined): boolean {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.some((entry) => entry.trim().length > 0);
  }
  return false;
}

function sortYearDisplayFacets(years: Iterable<string>): string[] {
  return [...new Set(years)].sort((a, b) => {
    if (a === "Ano a confirmar" && b !== "Ano a confirmar") return 1;
    if (b === "Ano a confirmar" && a !== "Ano a confirmar") return -1;
    const numA = Number(a);
    const numB = Number(b);
    const validA = Number.isInteger(numA) && /^\d{4}$/.test(a);
    const validB = Number.isInteger(numB) && /^\d{4}$/.test(b);
    if (validA && validB) return numB - numA;
    if (validA) return -1;
    if (validB) return 1;
    return a.localeCompare(b, "pt-BR");
  });
}

export function isStaticInitiativeSlug(slug: string): boolean {
  return STATIC_INITIATIVE_SLUGS.has(slug);
}

export function getInitiativeHref(slug: string): string {
  if (isStaticInitiativeSlug(slug)) {
    return `/projetos/${slug}/`;
  }
  return `/projetos/ver/?slug=${encodeURIComponent(slug)}`;
}

export function getStaticCatalogSnapshot(): CatalogSnapshot {
  return getCatalogSnapshot();
}

export function listHistoryChaptersFromSnapshot(
  snapshot: CatalogSnapshot,
): HistoryChapter[] {
  return [...snapshot.chapters].sort((a, b) => a.number - b.number);
}

export function queryInitiativesFromSnapshot(
  snapshot: CatalogSnapshot,
  filters?: InitiativeFilters,
): InitiativeRecord[] {
  if (!filters) {
    return [...snapshot.initiatives];
  }

  return snapshot.initiatives.filter((item) => {
    if (filters.kind !== undefined && item.kind !== filters.kind) {
      return false;
    }
    if (filters.pillar !== undefined && item.pillar !== filters.pillar) {
      return false;
    }
    if (
      filters.territory !== undefined &&
      item.territory !== filters.territory
    ) {
      return false;
    }
    if (filters.status !== undefined && item.status !== filters.status) {
      return false;
    }
    if (
      filters.featuredOnHome !== undefined &&
      item.featuredOnHome !== filters.featuredOnHome
    ) {
      return false;
    }
    return true;
  });
}

export function getInitiativeViewFromSnapshot(
  snapshot: CatalogSnapshot,
  slug: string,
): InitiativeView | null {
  const initiative = snapshot.initiatives.find((entry) => entry.slug === slug);
  if (!initiative) {
    return null;
  }

  const initiativeMap = new Map(
    snapshot.initiatives.map((entry) => [entry.slug, entry] as const),
  );

  const linkedIds = new Set(
    (snapshot.archiveInitiativeLinks ?? [])
      .filter((link) => link.initiativeSlug === initiative.slug)
      .map((link) => link.archiveId),
  );
  const projectArchive = snapshot.archive.filter(
    (item) => item.projectSlug === initiative.slug || linkedIds.has(item.id),
  );
  const cover =
    snapshot.archive.find((item) => item.id === initiative.coverMediaId) ??
    projectArchive[0] ??
    null;

  const gallery: ArchiveItem[] = [];
  const seenIds = new Set<string>();
  if (cover && (cover.projectSlug === initiative.slug || linkedIds.has(cover.id))) {
    gallery.push(cover);
    seenIds.add(cover.id);
  }
  for (const item of projectArchive) {
    if (!seenIds.has(item.id)) {
      gallery.push(item);
      seenIds.add(item.id);
    }
  }

  const related: InitiativeRecord[] = [];
  for (const relatedSlug of initiative.relatedSlugs ?? []) {
    if (relatedSlug === initiative.slug) continue;
    const match = initiativeMap.get(relatedSlug);
    if (match) {
      related.push(match);
    }
  }

  const chapterSet = new Set<number>(initiative.chapterNumbers ?? []);
  const chapters = listHistoryChaptersFromSnapshot(snapshot).filter(
    (chapter) =>
      chapterSet.has(chapter.number) ||
      chapter.initiativeSlugs.includes(initiative.slug),
  );

  const visibleSectionKeys = ORDERED_SECTION_KEYS.filter((key) =>
    isSectionValueVisible(initiative.sections[key]),
  );

  const howItWorksLabel =
    initiative.status === "Histórico" || initiative.status === "Concluído"
      ? "Como funcionava"
      : "Como funciona";

  return {
    initiative,
    cover,
    gallery,
    related,
    chapters,
    visibleSectionKeys,
    howItWorksLabel,
  };
}

export function listArchiveRecordsFromSnapshot(
  snapshot: CatalogSnapshot,
  filters?: ArchiveFilters,
): ArchiveRecordsResult {
  const initiativeTitleBySlug = new Map(
    snapshot.initiatives.map((item) => [item.slug, item.title] as const),
  );

  const projectSlugs = new Set<string>();
  const years = new Set<string>();
  const territories = new Set<Territory>();
  const categories = new Set<ArchiveCategory>();

  for (const item of snapshot.archive) {
    projectSlugs.add(item.projectSlug);
    years.add(item.yearDisplay);
    territories.add(item.territory);
    categories.add(item.category);
  }

  const archiveIds = new Set(snapshot.archive.map((item) => item.id));
  for (const link of snapshot.archiveInitiativeLinks ?? []) {
    if (archiveIds.has(link.archiveId) && initiativeTitleBySlug.has(link.initiativeSlug)) {
      projectSlugs.add(link.initiativeSlug);
    }
  }

  const projects = [...projectSlugs]
    .map((slug) => ({
      slug,
      title: initiativeTitleBySlug.get(slug) ?? slug,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  const items = snapshot.archive.filter((item) => {
    if (filters?.projectSlug && item.projectSlug !== filters.projectSlug &&
        !(snapshot.archiveInitiativeLinks ?? []).some(
          (link) => link.archiveId === item.id && link.initiativeSlug === filters.projectSlug,
        )) {
      return false;
    }
    if (filters?.yearDisplay && item.yearDisplay !== filters.yearDisplay) {
      return false;
    }
    if (filters?.territory && item.territory !== filters.territory) {
      return false;
    }
    if (filters?.category && item.category !== filters.category) {
      return false;
    }
    return true;
  });

  return {
    items,
    facets: {
      projects,
      years: sortYearDisplayFacets(years),
      territories: [...territories],
      categories: [...categories],
    },
  };
}

export function getArchiveEventSequenceFromSnapshot(
  snapshot: CatalogSnapshot,
  itemId: string,
): ArchiveEventSequence | null {
  const target = snapshot.archive.find((item) => item.id === itemId);
  if (!target) {
    return null;
  }

  const groupItems = snapshot.archive.filter(
    (item) => item.eventGroupId === target.eventGroupId,
  );
  const currentIndex = groupItems.findIndex((item) => item.id === itemId);
  if (currentIndex === -1) {
    return null;
  }

  return {
    groupLabel: target.eventGroupLabel,
    items: groupItems,
    currentIndex,
    prevId: currentIndex > 0 ? groupItems[currentIndex - 1].id : null,
    nextId:
      currentIndex < groupItems.length - 1
        ? groupItems[currentIndex + 1].id
        : null,
  };
}

export function deriveProjectsShowcase(snapshot: CatalogSnapshot): Project[] {
  return snapshot.initiatives
    .filter(
      (initiative) =>
        initiative.showcase !== undefined &&
        (HOME_SHOWCASE_SLUGS.has(initiative.slug) ||
          !isStaticInitiativeSlug(initiative.slug) ||
          initiative.featuredOnHome),
    )
    .map((initiative) => ({
      id: initiative.slug,
      slug: initiative.slug,
      title: initiative.title,
      eyebrow: initiative.eyebrow,
      pillar: initiative.pillar,
      showcase: initiative.showcase!,
      ...(initiative.stack ? { stack: initiative.stack } : {}),
      description: initiative.summary,
      location: initiative.territory,
      status: initiative.status,
      featured: initiative.featuredOnHome,
      href: sanitizePublicHref(initiative.externalHref) ?? getInitiativeHref(initiative.slug),
    }));
}

function toAgendaStatus(initiative: InitiativeRecord): CulturalEvent["status"] {
  if (initiative.status === "Sazonal") return "Sazonal";
  if (initiative.status === "Ativo") return "Confirmado";
  return "Em breve";
}

function toAgendaWhen(initiative: InitiativeRecord): string {
  if (initiative.slug === "carnaboia") return "Temporada de carnaval";
  if (initiative.slug === "meu-bloquinho") return "Pré-carnaval e carnaval";
  if (initiative.slug === "olhares") return "Em programação";
  return initiative.yearLabel;
}

export function deriveCulturalEvents(
  snapshot: CatalogSnapshot,
): CulturalEvent[] {
  return queryInitiativesFromSnapshot(snapshot, { pillar: "Cultura" })
    .filter(
      (initiative) =>
        AGENDA_SLUGS.has(initiative.slug) ||
        (!isStaticInitiativeSlug(initiative.slug) &&
          (initiative.kind === "evento" ||
            initiative.status === "Ativo" ||
            initiative.status === "Sazonal")),
    )
    .map((initiative) => ({
      id: initiative.slug,
      title:
        initiative.slug === "olhares" ? "Olhares — mostra" : initiative.title,
      eyebrow: initiative.eyebrow,
      location: initiative.territory,
      when: toAgendaWhen(initiative),
      description: initiative.summary,
      status: toAgendaStatus(initiative),
      href: getInitiativeHref(initiative.slug),
    }));
}

export function deriveImpactMetrics(snapshot: CatalogSnapshot): ImpactMetric[] {
  const totalInitiatives = String(snapshot.initiatives.length).padStart(2, "0");

  return [
    {
      value: "02",
      label: "Territórios conectados",
      description: "Bonito-MS e Belo Horizonte-MG",
      tone: "mint",
    },
    {
      value: "04",
      label: "Pilares de impacto",
      description: "Tecnologia, cultura, saúde e diversidade",
      tone: "lime",
    },
    {
      value: totalInitiatives,
      label: "Iniciativas no hub",
      description: "Projetos, eventos, produtos e memórias",
      tone: "mint",
    },
  ];
}
