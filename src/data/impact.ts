import { getCatalogSnapshot } from "@/domain/catalog";

export interface ImpactMetric {
  value: string;
  label: string;
  description: string;
  tone?: "mint" | "lime";
}

const totalInitiatives = String(
  getCatalogSnapshot().initiatives.length,
).padStart(2, "0");

/** Indicadores versionados de transparência/impacto (fallback estático alimentado pelo catálogo). */
export const impactMetrics: readonly ImpactMetric[] = [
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
] as const;
