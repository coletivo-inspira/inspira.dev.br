"use client";

import { useMemo, type ReactNode } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { SiteShell } from "@/components/SiteShell/SiteShell";
import { resolveMedia, sanitizePublicHref } from "@/domain/mediaAdapter";
import { withBasePath } from "@/lib/basePath";
import {
  getInitiativeHref,
  getInitiativeViewFromSnapshot,
} from "@/lib/catalogLive";
import type { ProjectPillar } from "@/types/project";
import styles from "./PillarShowcase.module.css";

export interface PillarHighlight {
  eyebrow: string;
  title: string;
  description: string;
  note?: string;
  href?: string;
  ctaLabel?: string;
  accent?: "white" | "lime" | "mint";
}

export interface PillarShowcaseItemRef {
  slug: string;
  customNote?: string;
}

export interface PillarShowcaseGroup {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  items: readonly PillarShowcaseItemRef[];
}

export interface PillarArchiveLink {
  label: string;
  href: string;
}

export interface PillarShowcaseProps {
  eyebrow: string;
  badgeLabel: string;
  accentTone?: "lime" | "orange" | "mint" | "mustard";
  title: string;
  lead: string;
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  highlights?: readonly PillarHighlight[];
  groups: readonly PillarShowcaseGroup[];
  pillars?: readonly ProjectPillar[];
  archiveBandTitle: string;
  archiveBandDescription: string;
  archiveLinks: readonly PillarArchiveLink[];
  children?: ReactNode;
}

export function PillarShowcase({
  eyebrow,
  badgeLabel,
  accentTone = "lime",
  title,
  lead,
  primaryAction,
  secondaryAction,
  highlights,
  groups,
  pillars,
  archiveBandTitle,
  archiveBandDescription,
  archiveLinks,
  children,
}: PillarShowcaseProps) {
  const { snapshot } = useLiveCatalog();

  const resolvedGroups = useMemo<readonly PillarShowcaseGroup[]>(() => {
    if (!pillars || pillars.length === 0) {
      return groups;
    }

    const curatedSlugs = new Set(
      groups.flatMap((group) => group.items.map((item) => item.slug)),
    );
    const pillarSet = new Set(pillars);
    const dynamicItems: PillarShowcaseItemRef[] = snapshot.initiatives
      .filter(
        (initiative) =>
          pillarSet.has(initiative.pillar) && !curatedSlugs.has(initiative.slug),
      )
      .map((initiative) => ({ slug: initiative.slug }));

    if (dynamicItems.length === 0) {
      return groups;
    }

    return [
      ...groups,
      {
        id: "novas-iniciativas",
        eyebrow: "Aprovadas pela comunidade",
        title: "Novas iniciativas desta frente",
        description:
          "Frentes cadastradas por membros e publicadas no catálogo vivo do Coletivo Inspira.",
        items: dynamicItems,
      },
    ];
  }, [groups, pillars, snapshot.initiatives]);
  return (
    <SiteShell>
      <article className={styles.page}>
        <div className="section-container">
          <header className={styles.hero}>
            <div className={styles.heroTop}>
              <p className="eyebrow">{eyebrow}</p>
              <span className={styles.pillarTag} data-tone={accentTone}>
                {badgeLabel}
              </span>
            </div>

            <h1 className={styles.title}>{title}</h1>
            <p className={styles.lead}>{lead}</p>

            <div className={styles.actions}>
              <a
                className="button buttonPrimary"
                href={withBasePath(primaryAction.href)}
              >
                {primaryAction.label}
              </a>
              {secondaryAction ? (
                <a
                  className="button buttonSecondary"
                  href={withBasePath(secondaryAction.href)}
                >
                  {secondaryAction.label}
                </a>
              ) : null}
            </div>
          </header>

          {highlights && highlights.length > 0 ? (
            <section
              className={styles.highlightsGrid}
              aria-label="Destaques curatoriais"
            >
              {highlights.map((item) => (
                <article
                  key={item.title}
                  className={styles.highlightCard}
                  data-accent={item.accent ?? "white"}
                >
                  <p className="eyebrow">{item.eyebrow}</p>
                  <h2>{item.title}</h2>
                  <p>{item.description}</p>
                  {item.note ? (
                    <p className={styles.highlightNote}>{item.note}</p>
                  ) : null}
                  {item.href && item.ctaLabel ? (
                    <a
                      className={styles.highlightLink}
                      href={withBasePath(item.href)}
                    >
                      {item.ctaLabel} →
                    </a>
                  ) : null}
                </article>
              ))}
            </section>
          ) : null}

          {resolvedGroups.map((group) => (
            <section
              key={group.id}
              id={group.id}
              className={styles.groupSection}
              aria-labelledby={`${group.id}-heading`}
            >
              <div className={styles.groupHeader}>
                <p className="eyebrow">{group.eyebrow}</p>
                <h2 id={`${group.id}-heading`}>{group.title}</h2>
                <p>{group.description}</p>
              </div>

              <div className={styles.cardGrid}>
                {group.items.map(({ slug, customNote }) => {
                  const view = getInitiativeViewFromSnapshot(snapshot, slug);
                  if (!view) return null;
                  const { initiative, cover } = view;
                  const coverMedia = cover ? resolveMedia(cover.media) : null;
                  const externalHref = sanitizePublicHref(initiative.externalHref);
                  const noteToShow = customNote ?? initiative.epistemicNote;
                  const initiativeHref = withBasePath(
                    getInitiativeHref(initiative.slug),
                  );

                  return (
                    <article key={initiative.slug} className={styles.card}>
                      {coverMedia ? (
                        <div className={styles.cardPlate}>
                          <EditorialPlate
                            media={coverMedia}
                            alt={initiative.title}
                            title={initiative.title}
                            badgeText={initiative.yearLabel}
                            variant="card"
                            sizes="(max-width: 719px) 100vw, (max-width: 1079px) 50vw, 33vw"
                          />
                        </div>
                      ) : null}

                      <div className={styles.cardBody}>
                        <div className={styles.cardMetaRow}>
                          <span>{initiative.eyebrow}</span>
                          <span>{initiative.territory}</span>
                        </div>

                        <EpistemicBadge
                          kind={initiative.kind}
                          status={initiative.status}
                          epistemic={initiative.epistemic}
                          compact
                        />

                        <h3 className={styles.cardTitle}>
                          <a href={initiativeHref}>{initiative.title}</a>
                        </h3>

                        <p className={styles.cardSummary}>
                          {initiative.summary}
                        </p>

                        {noteToShow ? (
                          <p className={styles.cardNote}>{noteToShow}</p>
                        ) : null}
                      </div>

                      <div className={styles.cardFooter}>
                        <a className={styles.cardLink} href={initiativeHref}>
                          Ler ficha completa →
                        </a>
                        {externalHref ? (
                          <a
                            className={styles.externalLink}
                            href={withBasePath(externalHref)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Abrir site ↗
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          <aside
            className={styles.archiveBand}
            aria-label="Acervo e memória relacionados"
          >
            <div>
              <h2>{archiveBandTitle}</h2>
              <p>{archiveBandDescription}</p>
            </div>
            <div className={styles.archiveLinks}>
              {archiveLinks.map((link) => (
                <a
                  key={link.href}
                  className={styles.archiveLinkBtn}
                  href={withBasePath(link.href)}
                >
                  {link.label} →
                </a>
              ))}
            </div>
          </aside>
        </div>

        {children ? <div className={styles.extraSlot}>{children}</div> : null}
      </article>
    </SiteShell>
  );
}
