"use client";

import { useMemo, useState } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { resolveMedia } from "@/domain/mediaAdapter";
import type {
  InitiativeFilters,
  InitiativeKind,
  InitiativeStatus,
  Territory,
} from "@/domain/types";
import { withBasePath } from "@/lib/basePath";
import {
  getInitiativeHref,
  getInitiativeViewFromSnapshot,
  queryInitiativesFromSnapshot,
} from "@/lib/catalogLive";
import type { ProjectPillar } from "@/types/project";
import styles from "./ProjectsDirectory.module.css";

const KIND_OPTIONS: ReadonlyArray<{
  value: InitiativeKind;
  label: string;
  description: string;
}> = [
  {
    value: "projeto",
    label: "Projeto",
    description: "Frentes comunitárias, culturais, de cuidado e diversidade.",
  },
  {
    value: "produto",
    label: "Produto",
    description: "Ferramentas digitais abertas e gratuitas da rede.",
  },
  {
    value: "evento",
    label: "Evento",
    description: "Festas, oficinas, sessões e encontros presenciais.",
  },
  {
    value: "iniciativa-historica",
    label: "Iniciativa histórica",
    description: "Marcos documentados da trajetória do coletivo.",
  },
  {
    value: "servico-comercial",
    label: "Serviço comercial",
    description: "Ofertas B2B e produção cultural que sustentam a rede.",
  },
];

const KIND_LABELS: Record<InitiativeKind, string> = {
  projeto: "Projeto",
  produto: "Produto",
  evento: "Evento",
  "iniciativa-historica": "Iniciativa histórica",
  "servico-comercial": "Serviço comercial",
};

const PILLAR_OPTIONS: ReadonlyArray<{ value: ProjectPillar; label: string }> = [
  { value: "Tecnologia", label: "Tecnologia" },
  { value: "Cultura", label: "Cultura" },
  { value: "Saude", label: "Saúde" },
  { value: "Diversidade", label: "Diversidade" },
];

const TERRITORY_OPTIONS: ReadonlyArray<Territory> = [
  "Bonito-MS",
  "Belo Horizonte-MG",
  "Bonito-MS e Belo Horizonte-MG",
  "Digital",
  "Rede Inspira",
];

const STATUS_OPTIONS: ReadonlyArray<InitiativeStatus> = [
  "Ativo",
  "Em desenvolvimento",
  "Sazonal",
  "Concluído",
  "Histórico",
  "A confirmar",
];

export function ProjectsDirectoryClient() {
  const { snapshot } = useLiveCatalog();
  const [filters, setFilters] = useState<InitiativeFilters>({});

  const allInitiatives = useMemo(
    () => queryInitiativesFromSnapshot(snapshot),
    [snapshot],
  );
  const filteredInitiatives = useMemo(
    () => queryInitiativesFromSnapshot(snapshot, filters),
    [snapshot, filters],
  );

  const hasActiveFilters = Boolean(
    filters.kind || filters.pillar || filters.territory || filters.status,
  );

  const resetFilters = () => setFilters({});

  return (
    <div className={styles.wrapper}>
      <section
        className={styles.taxonomyLegend}
        aria-label="Diferenciação de taxonomia do catálogo"
      >
        {KIND_OPTIONS.map((item) => (
          <div key={item.value} className={styles.legendItem}>
            <strong className={styles.legendTitle}>{item.label}</strong>
            <p className={styles.legendDesc}>{item.description}</p>
          </div>
        ))}
      </section>

      <section
        className={styles.filterPanel}
        aria-label="Filtros do catálogo de iniciativas"
      >
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>
            Taxonomia (projetos, produtos, eventos, história e serviços)
          </span>
          <div
            className={styles.pills}
            role="group"
            aria-label="Filtrar por taxonomia"
          >
            {KIND_OPTIONS.map((item) => {
              const active = filters.kind === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={styles.pillButton}
                  aria-pressed={active}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      kind: active ? undefined : item.value,
                    }))
                  }
                >
                  {item.label} {active ? "×" : "+"}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Pilar</span>
          <div
            className={styles.pills}
            role="group"
            aria-label="Filtrar por pilar"
          >
            {PILLAR_OPTIONS.map((item) => {
              const active = filters.pillar === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={styles.pillButton}
                  aria-pressed={active}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      pillar: active ? undefined : item.value,
                    }))
                  }
                >
                  {item.label} {active ? "×" : "+"}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.selectRow}>
          <div className={styles.selectField}>
            <label className={styles.filterLabel} htmlFor="projects-territory">
              Território
            </label>
            <select
              id="projects-territory"
              className={styles.select}
              value={filters.territory ?? ""}
              onChange={(event) => {
                const value = (event.target.value || undefined) as
                  | Territory
                  | undefined;
                setFilters((prev) => ({ ...prev, territory: value }));
              }}
            >
              <option value="">Todos os territórios</option>
              {TERRITORY_OPTIONS.map((territory) => (
                <option key={territory} value={territory}>
                  {territory}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selectField}>
            <label className={styles.filterLabel} htmlFor="projects-status">
              Situação / status
            </label>
            <select
              id="projects-status"
              className={styles.select}
              value={filters.status ?? ""}
              onChange={(event) => {
                const value = (event.target.value || undefined) as
                  | InitiativeStatus
                  | undefined;
                setFilters((prev) => ({ ...prev, status: value }));
              }}
            >
              <option value="">Todos os status</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.statusBar}>
          <p className={styles.liveCounter} role="status" aria-live="polite">
            {filteredInitiatives.length === 0
              ? "Nenhuma iniciativa encontrada para os filtros selecionados."
              : `Exibindo ${filteredInitiatives.length} de ${allInitiatives.length} iniciativas`}
          </p>

          {hasActiveFilters ? (
            <button
              type="button"
              className={styles.clearButton}
              onClick={resetFilters}
            >
              Limpar filtros
            </button>
          ) : null}
        </div>
      </section>

      {filteredInitiatives.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>Nenhuma iniciativa encontrada</h2>
          <p>
            Ajuste os filtros de taxonomia, pilar, território ou status para
            visualizar as {allInitiatives.length} iniciativas catalogadas.
          </p>
          <button
            type="button"
            className={styles.clearButton}
            onClick={resetFilters}
          >
            Mostrar todas as iniciativas
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredInitiatives.map((item) => {
            const view = getInitiativeViewFromSnapshot(snapshot, item.slug);
            const coverMedia = view?.cover
              ? resolveMedia(view.cover.media)
              : null;
            const initiativeHref = withBasePath(getInitiativeHref(item.slug));

            return (
              <article
                key={item.slug}
                className={styles.card}
                data-kind={item.kind}
              >
                {coverMedia ? (
                  <div className={styles.cardPlate}>
                    <EditorialPlate
                      media={coverMedia}
                      alt={item.title}
                      title={item.title}
                      badgeText={item.yearLabel}
                      variant="card"
                      sizes="(max-width: 679px) 100vw, (max-width: 1079px) 50vw, 33vw"
                    />
                  </div>
                ) : null}

                <div className={styles.cardTopline}>
                  <span className={styles.kindTag} data-kind={item.kind}>
                    {KIND_LABELS[item.kind]}
                  </span>
                  <span className={styles.pillarTag}>
                    {item.pillar === "Saude" ? "Saúde" : item.pillar}
                  </span>
                </div>

                <div className={styles.cardBody}>
                  <p className={styles.cardEyebrow}>{item.eyebrow}</p>
                  <h2 className={styles.cardTitle}>
                    <a href={initiativeHref}>{item.title}</a>
                  </h2>
                  <EpistemicBadge
                    epistemic={item.epistemic}
                    status={item.status}
                    compact
                  />
                  <p className={styles.cardSummary}>{item.summary}</p>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.cardMeta}>
                    {item.territory} · {item.yearLabel}
                  </span>
                  <a className={styles.cardLink} href={initiativeHref}>
                    Abrir ficha →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
