import { listInitiatives } from "@/domain/catalog";
import type { InitiativeRecord } from "@/domain/types";

export interface CulturalEvent {
  id: string;
  title: string;
  eyebrow: string;
  location: string;
  when: string;
  description: string;
  status: "Confirmado" | "Em breve" | "Sazonal";
  href?: string;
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

const AGENDA_SLUGS = new Set(["carnaboia", "meu-bloquinho", "olhares"]);

/** Agenda cultural versionada alimentada pelo catálogo central. */
export const culturalEvents: readonly CulturalEvent[] = listInitiatives({
  pillar: "Cultura",
})
  .filter((initiative) => AGENDA_SLUGS.has(initiative.slug))
  .map((initiative) => ({
    id: initiative.slug,
    title:
      initiative.slug === "olhares"
        ? "Olhares — mostra"
        : initiative.title,
    eyebrow: initiative.eyebrow,
    location: initiative.territory,
    when: toAgendaWhen(initiative),
    description: initiative.summary,
    status: toAgendaStatus(initiative),
    href: `/projetos/${initiative.slug}/`,
  }));
