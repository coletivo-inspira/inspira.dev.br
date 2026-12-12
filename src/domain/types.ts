import type { ProjectPillar, ShowcaseTag } from "@/types/project";

export type EpistemicLevel =
  | "fato-comprovado"
  | "memoria-relatada"
  | "hipotese-historica";

export type ConfirmationDegree = "confirmado" | "parcial" | "em-apuracao";

export type InitiativeKind =
  | "projeto"
  | "produto"
  | "evento"
  | "iniciativa-historica"
  | "servico-comercial";

export type InitiativeStatus =
  | "Ativo"
  | "Em desenvolvimento"
  | "Concluído"
  | "Sazonal"
  | "Histórico"
  | "A confirmar";

export type Territory =
  | "Bonito-MS"
  | "Belo Horizonte-MG"
  | "Bonito-MS e Belo Horizonte-MG"
  | "Digital"
  | "Rede Inspira";

export type ArchiveCategory =
  | "Festa e celebração"
  | "Oficina e bastidores"
  | "Documento e memória"
  | "Encontro e cuidado"
  | "Tecnologia e código"
  | "Território e natureza";

export type MediaOrigin =
  | {
      type: "local";
      src: string;
      width: number;
      height: number;
      mediaType?: "image" | "video";
      posterSrc?: string;
      preserveVintage?: boolean;
    }
  | {
      type: "editorial-representation";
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
      type: "external-curated";
      provider: "google-drive-curated" | "cdn-permanente";
      stableId: string;
      fallbackSrc?: string;
      mediaType: "image" | "video" | "document";
      posterSrc?: string;
      width: number;
      height: number;
    };

export interface InitiativeSections {
  oQueE?: string;
  porQueNasceu?: string;
  comoFunciona?: string;
  oQueConstruimos?: string[];
  comoAconteceu?: string;
  oQueAprendemos?: string[];
  situacaoAtual?: string;
  proximosPassos?: string[];
}

export interface InitiativeRecord {
  slug: string;
  title: string;
  eyebrow: string;
  kind: InitiativeKind;
  pillar: ProjectPillar;
  showcase?: ShowcaseTag;
  territory: Territory;
  yearLabel: string;
  status: InitiativeStatus;
  epistemic: EpistemicLevel;
  epistemicNote?: string;
  featuredOnHome: boolean;
  externalHref?: string;
  stack?: string;
  summary: string;
  coverMediaId: string;
  sections: InitiativeSections;
  relatedSlugs?: string[];
  chapterNumbers?: number[];
}

export interface ArchiveItem {
  id: string;
  title: string;
  projectSlug: string;
  eventGroupId: string;
  eventGroupLabel: string;
  year: number | null;
  yearDisplay: string;
  territory: Territory;
  category: ArchiveCategory;
  caption: string;
  contextNote?: string;
  epistemic: EpistemicLevel;
  historicalRecord: boolean;
  chapterNumber?: number;
  aspectHint: "portrait" | "landscape" | "square" | "wide";
  media: MediaOrigin;
  usageAuthorized?: boolean;
  authorizationNote?: string;
  provenance?: string;
  confirmationDegree?: ConfirmationDegree;
  exifStripped?: boolean;
  sensitiveContentChecked?: boolean;
}

export interface HistoryChapter {
  number: number;
  code: string;
  anchorId: string;
  title: string;
  periodLabel: string;
  timelineMark: string;
  summary: string;
  narrative: string[];
  epistemic: EpistemicLevel;
  epistemicNote?: string;
  initiativeSlugs: string[];
  archiveIds: string[];
}

export interface InitiativeFilters {
  kind?: InitiativeKind;
  pillar?: ProjectPillar;
  territory?: Territory;
  status?: InitiativeStatus;
  featuredOnHome?: boolean;
}

export interface InitiativeView {
  initiative: InitiativeRecord;
  cover: ArchiveItem | null;
  gallery: ArchiveItem[];
  related: InitiativeRecord[];
  chapters: HistoryChapter[];
  visibleSectionKeys: Array<keyof InitiativeSections>;
  howItWorksLabel: "Como funciona" | "Como funcionava";
}

export interface ArchiveFilters {
  projectSlug?: string;
  yearDisplay?: string;
  territory?: Territory;
  category?: ArchiveCategory;
}

export interface ArchiveFacets {
  projects: Array<{ slug: string; title: string }>;
  years: string[];
  territories: Territory[];
  categories: ArchiveCategory[];
}

export interface ArchiveRecordsResult {
  items: ArchiveItem[];
  facets: ArchiveFacets;
}

export interface ArchiveEventSequence {
  groupLabel: string;
  items: ArchiveItem[];
  currentIndex: number;
  prevId: string | null;
  nextId: string | null;
}

export interface CatalogSnapshot {
  initiatives: readonly InitiativeRecord[];
  archive: readonly ArchiveItem[];
  chapters: readonly HistoryChapter[];
  archiveInitiativeLinks?: readonly { archiveId: string; initiativeSlug: string }[];
}
