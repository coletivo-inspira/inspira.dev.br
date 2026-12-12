"use client";

import { useMemo } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { HistoryTimeline } from "@/components/HistoryTimeline/HistoryTimeline";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { resolveMedia } from "@/domain/mediaAdapter";
import { withBasePath } from "@/lib/basePath";
import {
  getInitiativeHref,
  listArchiveRecordsFromSnapshot,
  listHistoryChaptersFromSnapshot,
  queryInitiativesFromSnapshot,
} from "@/lib/catalogLive";
import institutional from "@/app/institutional.module.css";
import styles from "@/app/historia/Historia.module.css";

export function HistoriaLiveClient() {
  const { snapshot } = useLiveCatalog();

  const chapters = useMemo(
    () => listHistoryChaptersFromSnapshot(snapshot),
    [snapshot],
  );
  const { items: archiveItems } = useMemo(
    () => listArchiveRecordsFromSnapshot(snapshot),
    [snapshot],
  );
  const allInitiatives = useMemo(
    () => queryInitiativesFromSnapshot(snapshot),
    [snapshot],
  );

  const archiveById = useMemo(
    () => new Map(archiveItems.map((item) => [item.id, item] as const)),
    [archiveItems],
  );
  const initiativeBySlug = useMemo(
    () => new Map(allInitiatives.map((item) => [item.slug, item] as const)),
    [allInitiatives],
  );

  return (
    <SiteShell>
      <article className={institutional.page}>
        <div className="section-container">
          <header className={styles.exhibitionHero}>
            <div className={styles.heroIntro}>
              <p className="eyebrow">
                Exposição cultural · Linha do tempo em {chapters.length} capítulos
              </p>
              <h1>Antes de sermos coletivo, a gente já era movimento.</h1>
              <p className={institutional.lead}>
                Uma história construída entre encontros, ideias, festas, afetos,
                tecnologia e vontade de transformar.
              </p>
            </div>

            <aside
              className={styles.provenanceBox}
              aria-label="Rigor documental e marcos verificados"
            >
              <p className={styles.provenanceTitle}>
                Rigor histórico &amp; transparência
              </p>
              <div className={styles.provenanceGrid}>
                <div className={styles.provenanceItem}>
                  <strong>Marcos com data comprovada</strong>
                  <span>
                    05/07/2016 (playlist INSPIRA - BONITO MS) · Dezembro de 2019 (pasta
                    Projeto INSPIRA 2020) · 2024 e Agosto de 2024 (oficinas do Carnabóia
                    e participação no Desafio Liga Jovem).
                  </span>
                </div>
                <div className={styles.provenanceItem}>
                  <strong>Lacunas assumidas em apuração</strong>
                  <span>
                    Ingresso de 16/07 às 22h no Sítio Água Santa (ano exato em
                    confirmação) e registro de Taroré (período, formato e situação atual
                    a confirmar).
                  </span>
                </div>
              </div>
            </aside>
          </header>

          <div className={styles.timelineLayout}>
            <HistoryTimeline
              chapters={chapters.map((chapter) => ({
                anchorId: chapter.anchorId,
                code: chapter.code,
                title: chapter.title,
                timelineMark: chapter.timelineMark,
              }))}
            />

            <div className={styles.chapters}>
              {chapters.map((chapter, index) => {
                const chapterArchive = chapter.archiveIds
                  .map((id) => archiveById.get(id))
                  .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
                const chapterInitiatives = chapter.initiativeSlugs
                  .map((slug) => initiativeBySlug.get(slug))
                  .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

                const visibleMediaItems = chapterArchive.slice(0, 2);

                return (
                  <div className={styles.chapterWrap} key={chapter.anchorId}>
                    {index > 0 ? (
                      <div className={styles.riverConnector} aria-hidden="true">
                        <svg
                          viewBox="0 0 420 56"
                          className={styles.riverConnectorSvg}
                        >
                          <path
                            d="M210 2 C 168 18, 252 38, 210 54"
                            fill="none"
                            stroke="#133824"
                            strokeWidth="2.5"
                          />
                          <path
                            d="M150 28 C 190 12, 230 44, 270 28"
                            fill="none"
                            stroke="#A3E5C2"
                            strokeWidth="4"
                          />
                          <circle
                            cx="210"
                            cy="28"
                            r="6"
                            fill="#BAFF29"
                            stroke="#133824"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                    ) : null}

                    <section
                      id={chapter.anchorId}
                      className={styles.chapter}
                      data-tone={index % 2 === 1 ? "mint" : "base"}
                      aria-labelledby={`${chapter.anchorId}-title`}
                    >
                      <header className={styles.chapterHeader}>
                        <div className={styles.chapterTop}>
                          <div className={styles.chapterNumGroup}>
                            <span className={styles.chapterNumber}>{chapter.code}</span>
                            <span className={styles.chapterPeriod}>
                              {chapter.periodLabel}
                            </span>
                          </div>
                          <EpistemicBadge epistemic={chapter.epistemic} compact />
                        </div>
                        <h2
                          id={`${chapter.anchorId}-title`}
                          className={styles.chapterTitle}
                        >
                          {chapter.title}
                        </h2>
                        <p className={styles.chapterSummary}>{chapter.summary}</p>
                      </header>

                      <div className={styles.chapterBody}>
                        <div className={styles.chapterNarrative}>
                          {chapter.narrative.map((paragraph, pIdx) => (
                            <p key={`${chapter.anchorId}-p-${pIdx}`}>{paragraph}</p>
                          ))}

                          {chapter.epistemicNote ? (
                            <aside className={styles.epistemicBox}>
                              <strong>Nota documental</strong>
                              <p>{chapter.epistemicNote}</p>
                            </aside>
                          ) : null}

                          {chapterInitiatives.length > 0 ? (
                            <div className={styles.initiativesBlock}>
                              <span className={styles.subLabel}>
                                Iniciativas ligadas a este capítulo
                              </span>
                              <div className={styles.initiativeLinks}>
                                {chapterInitiatives.map((initiative) => (
                                  <a
                                    key={initiative.slug}
                                    href={withBasePath(getInitiativeHref(initiative.slug))}
                                    className={styles.initiativeChip}
                                  >
                                    <span>{initiative.title}</span>
                                    {initiative.status === "A confirmar" ? (
                                      <span>· A confirmar</span>
                                    ) : null}
                                    <span aria-hidden="true">-&gt;</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <div className={styles.mediaColumn}>
                          {visibleMediaItems.map((record) => {
                            const resolved = resolveMedia(record.media);
                            return (
                              <div className={styles.archiveCard} key={record.id}>
                                <div className={styles.archiveMeta}>
                                  <span className={styles.archiveYear}>
                                    {record.yearDisplay}
                                  </span>
                                  <EpistemicBadge
                                    epistemic={record.epistemic}
                                    historicalRecord={record.historicalRecord}
                                    compact
                                  />
                                </div>

                                <EditorialPlate
                                  media={resolved}
                                  alt={record.title}
                                  title={record.title}
                                  variant="card"
                                  priority={index === 0}
                                />

                                <h3 className={styles.archiveTitle}>{record.title}</h3>
                                <p className={styles.archiveCaption}>{record.caption}</p>

                                <a
                                  className={styles.archiveLink}
                                  href={withBasePath(
                                    `/arquivo-vivo/?projeto=${encodeURIComponent(
                                      record.projectSlug,
                                    )}`,
                                  )}
                                >
                                  Ver no Arquivo Vivo -&gt;
                                </a>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  </div>
                );
              })}
            </div>
          </div>

          <section className={styles.exhibitionFoot} aria-label="Continuar navegando">
            <p className="eyebrow">Acervo aberto</p>
            <h2>A memória segue viva — e cada registro pode ganhar novas fontes.</h2>
            <p>
              Explore todos os documentos, fotografias preservadas e pranchas editoriais
              no Arquivo Vivo, ou leia o manifesto que guia nossas frentes atuais.
            </p>
            <div className={institutional.actions}>
              <a className="button buttonPrimary" href={withBasePath("/arquivo-vivo/")}>
                Abrir Arquivo Vivo
              </a>
              <a className="button buttonSecondary" href={withBasePath("/manifesto/")}>
                Ler o Manifesto
              </a>
              <a className="button buttonSecondary" href={withBasePath("/projetos/")}>
                Ver as {allInitiatives.length} iniciativas
              </a>
            </div>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
