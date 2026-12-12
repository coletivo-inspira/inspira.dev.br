"use client";

import { useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { resolveMedia, sanitizePublicHref } from "@/domain/mediaAdapter";
import type { InitiativeSections } from "@/domain/types";
import { withBasePath } from "@/lib/basePath";
import {
  getInitiativeHref,
  getInitiativeViewFromSnapshot,
} from "@/lib/catalogLive";
import styles from "@/app/projetos/[slug]/ProjectDetail.module.css";

export interface ProjectDetailClientProps {
  slug?: string | null;
}

export function ProjectDetailClient({ slug }: ProjectDetailClientProps) {
  const { snapshot, isLoading } = useLiveCatalog();
  const normalizedSlug = slug?.trim() ?? "";

  const view = useMemo(
    () =>
      normalizedSlug
        ? getInitiativeViewFromSnapshot(snapshot, normalizedSlug)
        : null,
    [snapshot, normalizedSlug],
  );

  useEffect(() => {
    if (view && typeof document !== "undefined") {
      document.title = `${view.initiative.title} | Coletivo Inspira`;
    }
  }, [view]);

  if (!normalizedSlug) {
    return (
      <SiteShell>
        <article className={styles.page}>
          <div className="section-container">
            <nav className={styles.breadcrumb} aria-label="Caminho de navegação">
              <a href={withBasePath("/")}>Início</a>
              <span aria-hidden="true">/</span>
              <a href={withBasePath("/projetos/")}>Projetos</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Ficha de iniciativa</span>
            </nav>

            <header className={styles.heroInfo}>
              <p className="eyebrow">Catálogo do ecossistema</p>
              <h1 className={styles.title}>Selecione uma iniciativa do catálogo</h1>
              <p className={styles.summary}>
                Informe um identificador válido na URL ou navegue pelo catálogo
                completo para abrir a ficha detalhada de uma iniciativa pública.
              </p>
              <div className={styles.heroActions}>
                <a className="button buttonPrimary" href={withBasePath("/projetos/")}>
                  Explorar todas as iniciativas
                </a>
                <a className="button buttonSecondary" href={withBasePath("/arquivo-vivo/")}>
                  Abrir Arquivo Vivo
                </a>
              </div>
            </header>
          </div>
        </article>
      </SiteShell>
    );
  }

  if (!view && isLoading) {
    return (
      <SiteShell>
        <article className={styles.page}>
          <div className="section-container">
            <nav className={styles.breadcrumb} aria-label="Caminho de navegação">
              <a href={withBasePath("/")}>Início</a>
              <span aria-hidden="true">/</span>
              <a href={withBasePath("/projetos/")}>Projetos</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Carregando</span>
            </nav>

            <header className={styles.heroInfo} role="status" aria-live="polite">
              <p className="eyebrow">Catálogo ao vivo</p>
              <h1 className={styles.title}>Carregando ficha da iniciativa...</h1>
              <p className={styles.summary}>
                Buscando os dados públicos atualizados no catálogo do Coletivo Inspira.
              </p>
            </header>
          </div>
        </article>
      </SiteShell>
    );
  }

  if (!view) {
    return (
      <SiteShell>
        <article className={styles.page}>
          <div className="section-container">
            <nav className={styles.breadcrumb} aria-label="Caminho de navegação">
              <a href={withBasePath("/")}>Início</a>
              <span aria-hidden="true">/</span>
              <a href={withBasePath("/projetos/")}>Projetos</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Não encontrada</span>
            </nav>

            <header className={styles.heroInfo}>
              <p className="eyebrow">Catálogo do ecossistema</p>
              <h1 className={styles.title}>Iniciativa não encontrada</h1>
              <p className={styles.summary}>
                Não localizamos uma iniciativa pública publicada com o identificador{" "}
                <span className="font-mono-tabular">{normalizedSlug}</span>. Se ela foi
                enviada recentemente por um membro, pode ainda estar aguardando
                aprovação editorial.
              </p>
              <div className={styles.heroActions}>
                <a className="button buttonPrimary" href={withBasePath("/projetos/")}>
                  Ver todas as iniciativas
                </a>
                <a className="button buttonSecondary" href={withBasePath("/membro/")}>
                  Ir para o Portal de Membros
                </a>
              </div>
            </header>
          </div>
        </article>
      </SiteShell>
    );
  }

  const {
    initiative,
    cover,
    gallery,
    related,
    chapters,
    visibleSectionKeys,
    howItWorksLabel,
  } = view;

  const sectionLabels: Record<keyof InitiativeSections, string> = {
    oQueE: "O que é",
    porQueNasceu: "Por que nasceu",
    comoFunciona: howItWorksLabel,
    oQueConstruimos: "O que construímos",
    comoAconteceu: "Como aconteceu",
    oQueAprendemos: "O que aprendemos",
    situacaoAtual: "Situação atual",
    proximosPassos: "Próximos passos",
  };

  const externalHref = sanitizePublicHref(initiative.externalHref);
  const resolvedCover = cover ? resolveMedia(cover.media) : null;
  const isEditorialCover = cover?.media.type === "editorial-representation";

  return (
    <SiteShell>
      <article className={styles.page}>
        <div className="section-container">
          <nav className={styles.breadcrumb} aria-label="Caminho de navegação">
            <a href={withBasePath("/")}>Início</a>
            <span aria-hidden="true">/</span>
            <a href={withBasePath("/projetos/")}>Projetos</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{initiative.title}</span>
          </nav>

          <header className={styles.heroGrid}>
            <div className={styles.heroInfo}>
              <p className="eyebrow">{initiative.eyebrow}</p>

              <div className={styles.badgeStrip}>
                <EpistemicBadge
                  kind={initiative.kind}
                  status={initiative.status}
                  epistemic={initiative.epistemic}
                />
              </div>

              <h1 className={styles.title}>{initiative.title}</h1>
              <p className={styles.summary}>{initiative.summary}</p>

              <dl className={styles.metaFacts}>
                <div className={styles.factBox}>
                  <dt className={styles.factLabel}>Território</dt>
                  <dd className={styles.factValue}>{initiative.territory}</dd>
                </div>
                <div className={styles.factBox}>
                  <dt className={styles.factLabel}>Período / Ciclo</dt>
                  <dd className={styles.factValue}>{initiative.yearLabel}</dd>
                </div>
                <div className={styles.factBox}>
                  <dt className={styles.factLabel}>Pilar</dt>
                  <dd className={styles.factValue}>
                    {initiative.pillar === "Saude" ? "Saúde" : initiative.pillar}
                  </dd>
                </div>
              </dl>

              {initiative.epistemicNote ? (
                <aside className={styles.epistemicCallout}>
                  <strong>Nota documental e rigor histórico</strong>
                  <p>{initiative.epistemicNote}</p>
                </aside>
              ) : null}

              <div className={styles.heroActions}>
                {externalHref ? (
                  <a
                    className="button buttonPrimary"
                    href={withBasePath(externalHref)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Acessar projeto externo ↗
                  </a>
                ) : null}
                {gallery.length > 0 ? (
                  <a
                    className="button buttonSecondary"
                    href={withBasePath(
                      `/arquivo-vivo/?projeto=${encodeURIComponent(initiative.slug)}`,
                    )}
                  >
                    Ver no Arquivo Vivo ({gallery.length})
                  </a>
                ) : null}
              </div>
            </div>

            {resolvedCover && cover ? (
              <div className={styles.heroCover}>
                <EditorialPlate
                  media={resolvedCover}
                  alt={cover.title}
                  title={cover.title}
                  badgeText={initiative.yearLabel}
                  variant="hero"
                  priority
                  sizes="(max-width: 979px) 100vw, 42vw"
                />
                <p className={styles.coverCaption}>
                  <span>{cover.caption}</span>
                  {isEditorialCover ? (
                    <span className={styles.editorialTag}>
                      Representação editorial
                    </span>
                  ) : null}
                </p>
              </div>
            ) : null}
          </header>

          {visibleSectionKeys.length > 0 ? (
            <section
              className={styles.sectionsBlock}
              aria-label="Ficha detalhada da iniciativa"
            >
              {visibleSectionKeys.map((key) => {
                const value = initiative.sections[key];
                if (!value) return null;

                return (
                  <article key={key} className={styles.sectionCard}>
                    <h2>{sectionLabels[key]}</h2>
                    {Array.isArray(value) ? (
                      <ul className={styles.sectionList}>
                        {value.map((entry, index) => (
                          <li key={`${key}-${index}`}>{entry}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{value}</p>
                    )}
                  </article>
                );
              })}
            </section>
          ) : null}

          {gallery.length > 0 ? (
            <section
              className={styles.subSection}
              aria-labelledby="project-gallery-heading"
            >
              <div className={styles.subHeader}>
                <div>
                  <p className="eyebrow">Acervo vinculado</p>
                  <h2 id="project-gallery-heading">Registros no Arquivo Vivo</h2>
                </div>
                <a
                  className="button buttonSecondary"
                  href={withBasePath(
                    `/arquivo-vivo/?projeto=${encodeURIComponent(initiative.slug)}`,
                  )}
                >
                  Abrir filtro no Arquivo Vivo →
                </a>
              </div>

              <div className={styles.galleryGrid}>
                {gallery.map((item) => {
                  const resolved = resolveMedia(item.media);
                  return (
                    <article key={item.id} className={styles.galleryCard}>
                      <EditorialPlate
                        media={resolved}
                        alt={item.title}
                        title={item.title}
                        badgeText={item.yearDisplay}
                        variant="card"
                        sizes="(max-width: 719px) 100vw, (max-width: 979px) 50vw, 33vw"
                      />
                      <div className={styles.galleryMeta}>
                        {item.category} · {item.yearDisplay}
                      </div>
                      <EpistemicBadge
                        epistemic={item.epistemic}
                        historicalRecord={item.historicalRecord}
                        compact
                      />
                      <h3>{item.title}</h3>
                      <p>{item.caption}</p>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {chapters.length > 0 ? (
            <section
              className={styles.subSection}
              aria-labelledby="project-chapters-heading"
            >
              <div className={styles.subHeader}>
                <div>
                  <p className="eyebrow">Linha do tempo</p>
                  <h2 id="project-chapters-heading">
                    Capítulos da nossa história
                  </h2>
                </div>
                <a
                  className="button buttonSecondary"
                  href={withBasePath("/historia/")}
                >
                  Ver narrativa completa
                </a>
              </div>

              <div className={styles.chapterGrid}>
                {chapters.map((chapter) => (
                  <a
                    key={chapter.anchorId}
                    className={styles.chapterCard}
                    href={withBasePath(`/historia/#${chapter.anchorId}`)}
                  >
                    <span className={styles.chapterCode}>
                      Capítulo {chapter.code} · {chapter.periodLabel}
                    </span>
                    <h3>{chapter.title}</h3>
                    <p>{chapter.summary}</p>
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          {related.length > 0 ? (
            <section
              className={styles.subSection}
              aria-labelledby="project-related-heading"
            >
              <div className={styles.subHeader}>
                <div>
                  <p className="eyebrow">Conexões na rede</p>
                  <h2 id="project-related-heading">Iniciativas relacionadas</h2>
                </div>
                <a
                  className="button buttonSecondary"
                  href={withBasePath("/projetos/")}
                >
                  Ver todas as iniciativas
                </a>
              </div>

              <div className={styles.relatedGrid}>
                {related.map((item) => (
                  <a
                    key={item.slug}
                    className={styles.relatedCard}
                    href={withBasePath(getInitiativeHref(item.slug))}
                  >
                    <EpistemicBadge
                      kind={item.kind}
                      status={item.status}
                      compact
                    />
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                    <span className={styles.relatedLink}>
                      Abrir ficha completa →
                    </span>
                  </a>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </article>
    </SiteShell>
  );
}

export function ProjectDetailQueryClient() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  return <ProjectDetailClient slug={slug} />;
}
