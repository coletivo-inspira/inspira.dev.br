import { archiveItems } from "@/data/archive";
import { historyChapters } from "@/data/chapters";
import { initiatives } from "@/data/initiatives";
import { resolveMedia } from "@/domain/mediaAdapter";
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

export { resolveMedia };
export type { ResolvedMedia } from "@/domain/mediaAdapter";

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

export function getCatalogSnapshot(): CatalogSnapshot {
  return {
    initiatives,
    archive: archiveItems,
    chapters: listHistoryChapters(),
  };
}

export function listInitiatives(
  filters?: InitiativeFilters,
): InitiativeRecord[] {
  if (!filters) {
    return [...initiatives];
  }

  return initiatives.filter((item) => {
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

export function getInitiativeView(slug: string): InitiativeView | null {
  const initiative = initiatives.find((entry) => entry.slug === slug);
  if (!initiative) {
    return null;
  }

  const initiativeMap = new Map(
    initiatives.map((entry) => [entry.slug, entry] as const),
  );

  const projectArchive = archiveItems.filter(
    (item) => item.projectSlug === initiative.slug,
  );
  const cover =
    archiveItems.find((item) => item.id === initiative.coverMediaId) ??
    projectArchive[0] ??
    null;

  const gallery: ArchiveItem[] = [];
  const seenIds = new Set<string>();
  if (cover && cover.projectSlug === initiative.slug) {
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
  const chapters = listHistoryChapters().filter(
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

export function listArchiveRecords(
  filters?: ArchiveFilters,
): ArchiveRecordsResult {
  const initiativeTitleBySlug = new Map(
    initiatives.map((item) => [item.slug, item.title] as const),
  );

  const projectSlugs = new Set<string>();
  const years = new Set<string>();
  const territories = new Set<Territory>();
  const categories = new Set<ArchiveCategory>();

  for (const item of archiveItems) {
    projectSlugs.add(item.projectSlug);
    years.add(item.yearDisplay);
    territories.add(item.territory);
    categories.add(item.category);
  }

  const projects = [...projectSlugs]
    .map((slug) => ({
      slug,
      title: initiativeTitleBySlug.get(slug) ?? slug,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  const items = archiveItems.filter((item) => {
    if (filters?.projectSlug && item.projectSlug !== filters.projectSlug) {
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

export function getArchiveEventSequence(
  itemId: string,
): ArchiveEventSequence | null {
  const target = archiveItems.find((item) => item.id === itemId);
  if (!target) {
    return null;
  }

  const groupItems = archiveItems.filter(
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

export function listHistoryChapters(): HistoryChapter[] {
  return [...historyChapters].sort((a, b) => a.number - b.number);
}
