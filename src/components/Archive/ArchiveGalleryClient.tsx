"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { resolveMedia } from "@/domain/mediaAdapter";
import type { ArchiveCategory, ArchiveFilters, Territory } from "@/domain/types";
import { listArchiveRecordsFromSnapshot } from "@/lib/catalogLive";
import { ArchiveLightbox } from "./ArchiveLightbox";
import styles from "./ArchiveGallery.module.css";

const INITIAL_BATCH_SIZE = 12;

const ASPECT_CLASS_MAP = {
  portrait: styles.aspectPortrait,
  landscape: styles.aspectLandscape,
  square: styles.aspectSquare,
  wide: styles.aspectWide,
} as const;

export function ArchiveGalleryClient() {
  const { snapshot } = useLiveCatalog();
  const [filters, setFilters] = useState<ArchiveFilters>({});
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_BATCH_SIZE);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const baseCatalog = useMemo(
    () => listArchiveRecordsFromSnapshot(snapshot),
    [snapshot],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projeto = params.get("projeto") ?? undefined;
    const ano = params.get("ano") ?? undefined;
    const territorio = params.get("territorio") as Territory | null;
    const categoria = params.get("categoria") as ArchiveCategory | null;

    const next: ArchiveFilters = {};
    if (
      projeto &&
      baseCatalog.facets.projects.some((project) => project.slug === projeto)
    ) {
      next.projectSlug = projeto;
    }
    if (ano && baseCatalog.facets.years.includes(ano)) {
      next.yearDisplay = ano;
    }
    if (territorio && baseCatalog.facets.territories.includes(territorio)) {
      next.territory = territorio;
    }
    if (categoria && baseCatalog.facets.categories.includes(categoria)) {
      next.category = categoria;
    }

    if (
      next.projectSlug ||
      next.yearDisplay ||
      next.territory ||
      next.category
    ) {
      setFilters(next);
      setVisibleCount(INITIAL_BATCH_SIZE);
    }
  }, [baseCatalog]);

  const syncUrlParams = useCallback((nextFilters: ArchiveFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (nextFilters.projectSlug) params.set("projeto", nextFilters.projectSlug);
    if (nextFilters.yearDisplay) params.set("ano", nextFilters.yearDisplay);
    if (nextFilters.territory) params.set("territorio", nextFilters.territory);
    if (nextFilters.category) params.set("categoria", nextFilters.category);
    const query = params.toString();
    const nextUrl = query
      ? `${window.location.pathname}?${query}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  const updateFilters = useCallback(
    (updater: (prev: ArchiveFilters) => ArchiveFilters) => {
      setFilters((prev) => {
        const next = updater(prev);
        syncUrlParams(next);
        return next;
      });
      setVisibleCount(INITIAL_BATCH_SIZE);
    },
    [syncUrlParams],
  );

  const resetFilters = useCallback(() => {
    const cleared: ArchiveFilters = {};
    setFilters(cleared);
    setVisibleCount(INITIAL_BATCH_SIZE);
    syncUrlParams(cleared);
  }, [syncUrlParams]);

  const { items, facets } = useMemo(
    () => listArchiveRecordsFromSnapshot(snapshot, filters),
    [snapshot, filters],
  );

  const projectTitleMap = useMemo(
    () =>
      new Map(
        baseCatalog.facets.projects.map((project) => [
          project.slug,
          project.title,
        ]),
      ),
    [baseCatalog.facets.projects],
  );

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount],
  );

  const hasActiveFilters = Boolean(
    filters.projectSlug ||
      filters.yearDisplay ||
      filters.territory ||
      filters.category,
  );

  const activeItem = useMemo(
    () =>
      activeItemId
        ? baseCatalog.items.find((item) => item.id === activeItemId) ?? null
        : null,
    [activeItemId, baseCatalog.items],
  );

  const remaining = Math.max(0, items.length - visibleItems.length);

  return (
    <div className={styles.wrapper}>
      <section
        className={styles.filterPanel}
        aria-label="Filtros combináveis do Arquivo Vivo"
      >
        <div className={styles.filterRowTop}>
          <div className={styles.selectField}>
            <label className={styles.filterLabel} htmlFor="archive-filter-project">
              Projeto ou iniciativa
            </label>
            <select
              id="archive-filter-project"
              className={styles.select}
              value={filters.projectSlug ?? ""}
              onChange={(event) => {
                const value = event.target.value || undefined;
                updateFilters((prev) => ({ ...prev, projectSlug: value }));
              }}
            >
              <option value="">Todos os projetos ({facets.projects.length})</option>
              {facets.projects.map((project) => (
                <option key={project.slug} value={project.slug}>
                  {project.title}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selectField}>
            <label className={styles.filterLabel} htmlFor="archive-filter-year">
              Ano ou período
            </label>
            <select
              id="archive-filter-year"
              className={styles.select}
              value={filters.yearDisplay ?? ""}
              onChange={(event) => {
                const value = event.target.value || undefined;
                updateFilters((prev) => ({ ...prev, yearDisplay: value }));
              }}
            >
              <option value="">Todos os períodos</option>
              {facets.years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.pillSection}>
          <span className={styles.filterLabel}>Categoria</span>
          <div
            className={styles.pills}
            role="group"
            aria-label="Filtrar por categoria"
          >
            {facets.categories.map((category) => {
              const active = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  className={styles.pillButton}
                  aria-pressed={active}
                  onClick={() =>
                    updateFilters((prev) => ({
                      ...prev,
                      category: active ? undefined : category,
                    }))
                  }
                >
                  {category} {active ? "×" : "+"}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.pillSection}>
          <span className={styles.filterLabel}>Território</span>
          <div
            className={styles.pills}
            role="group"
            aria-label="Filtrar por território"
          >
            {facets.territories.map((territory) => {
              const active = filters.territory === territory;
              return (
                <button
                  key={territory}
                  type="button"
                  className={styles.pillButton}
                  aria-pressed={active}
                  onClick={() =>
                    updateFilters((prev) => ({
                      ...prev,
                      territory: active ? undefined : territory,
                    }))
                  }
                >
                  {territory} {active ? "×" : "+"}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.statusBar}>
          <p className={styles.liveCounter} role="status" aria-live="polite">
            {items.length === 0
              ? "Nenhum registro encontrado para esta combinação."
              : `Exibindo ${visibleItems.length} de ${items.length} ${
                  items.length === 1 ? "registro" : "registros"
                }`}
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

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>Nenhum registro corresponde aos filtros ativos</h2>
          <p>
            Experimente remover um dos recortes de ano, território, categoria ou
            projeto para voltar ao acervo completo do Arquivo Vivo.
          </p>
          <button
            type="button"
            className={styles.clearButton}
            onClick={resetFilters}
          >
            Limpar filtros e mostrar todos ({baseCatalog.items.length})
          </button>
        </div>
      ) : (
        <>
          <div className={styles.masonry}>
            {visibleItems.map((item) => {
              const resolved = resolveMedia(item.media);
              const projectTitle =
                projectTitleMap.get(item.projectSlug) ?? item.projectSlug;
              const aspectClass = ASPECT_CLASS_MAP[item.aspectHint];

              return (
                <article
                  key={item.id}
                  className={`${styles.masonryItem} ${aspectClass}`}
                >
                  <div className={styles.card}>
                    <div className={styles.cardPlate}>
                      <EditorialPlate
                        media={resolved}
                        alt={item.title}
                        title={item.title}
                        badgeText={item.yearDisplay}
                        variant="card"
                        sizes="(max-width: 679px) 100vw, (max-width: 1079px) 50vw, 33vw"
                      />
                    </div>

                    <div className={styles.cardBody}>
                      <div className={styles.cardTopMeta}>
                        <span className={styles.cardCategory}>{item.category}</span>
                        <span className={styles.cardYear}>{item.yearDisplay}</span>
                      </div>

                      <EpistemicBadge
                        epistemic={item.epistemic}
                        historicalRecord={item.historicalRecord}
                        compact
                      />

                      <h2 className={styles.cardTitle}>
                        <button
                          type="button"
                          className={styles.cardTrigger}
                          onClick={(event) => {
                            triggerRef.current = event.currentTarget;
                            setActiveItemId(item.id);
                          }}
                          aria-label={`Abrir registro: ${item.title} (${item.yearDisplay})`}
                        >
                          {item.title}
                        </button>
                      </h2>
                      <p className={styles.cardCaption}>{item.caption}</p>

                      <div className={styles.cardFooter}>
                        <span>
                          {projectTitle} · {item.territory}
                        </span>
                        <span className={styles.cardCta} aria-hidden="true">
                          Abrir →
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {remaining > 0 ? (
            <div className={styles.loadMoreBox}>
              <p className={styles.progressText}>
                Exibindo {visibleItems.length} de {items.length} registros
              </p>
              <button
                type="button"
                className={styles.loadMoreButton}
                onClick={() =>
                  setVisibleCount((current) => current + INITIAL_BATCH_SIZE)
                }
              >
                Carregar mais registros (+{Math.min(INITIAL_BATCH_SIZE, remaining)})
              </button>
            </div>
          ) : null}
        </>
      )}

      <ArchiveLightbox
        activeItem={activeItem}
        projectTitle={
          activeItem
            ? projectTitleMap.get(activeItem.projectSlug) ?? activeItem.projectSlug
            : undefined
        }
        onSelectItemId={(nextId) => setActiveItemId(nextId)}
        onClose={() => setActiveItemId(null)}
        returnFocusTo={triggerRef.current}
      />
    </div>
  );
}
