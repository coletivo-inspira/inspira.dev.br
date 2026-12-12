"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { EpistemicBadge } from "@/components/EpistemicBadge/EpistemicBadge";
import { resolveMedia } from "@/domain/mediaAdapter";
import type { ArchiveItem } from "@/domain/types";
import { withBasePath } from "@/lib/basePath";
import {
  getArchiveEventSequenceFromSnapshot,
  getInitiativeHref,
} from "@/lib/catalogLive";
import styles from "./ArchiveLightbox.module.css";

export interface ArchiveLightboxProps {
  activeItem: ArchiveItem | null;
  projectTitle?: string;
  onSelectItemId: (itemId: string) => void;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
}

export function ArchiveLightbox({
  activeItem,
  projectTitle,
  onSelectItemId,
  onClose,
  returnFocusTo,
}: ArchiveLightboxProps) {
  const { snapshot } = useLiveCatalog();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (returnFocusTo) {
      lastTriggerRef.current = returnFocusTo;
    }
  }, [returnFocusTo]);

  const eventSequence = useMemo(
    () =>
      activeItem
        ? getArchiveEventSequenceFromSnapshot(snapshot, activeItem.id)
        : null,
    [snapshot, activeItem],
  );

  const hasEventSequence =
    eventSequence !== null && eventSequence.items.length > 1;

  const restoreFocus = useCallback(() => {
    const target = returnFocusTo ?? lastTriggerRef.current;
    if (target && typeof target.focus === "function" && target.isConnected) {
      requestAnimationFrame(() => target.focus());
    }
  }, [returnFocusTo]);

  const handleClose = useCallback(() => {
    onClose();
    restoreFocus();
  }, [onClose, restoreFocus]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeItem) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
        closeBtnRef.current?.focus();
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [activeItem]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onNativeClose = () => {
      handleClose();
    };
    dialog.addEventListener("close", onNativeClose);
    return () => dialog.removeEventListener("close", onNativeClose);
  }, [handleClose]);

  useEffect(() => {
    if (!activeItem) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (dialogRef.current?.open && typeof dialogRef.current.close === "function") {
          dialogRef.current.close();
        } else {
          handleClose();
        }
        return;
      }

      if (!hasEventSequence || !eventSequence) return;

      if (event.key === "ArrowLeft" && eventSequence.prevId) {
        event.preventDefault();
        onSelectItemId(eventSequence.prevId);
      } else if (event.key === "ArrowRight" && eventSequence.nextId) {
        event.preventDefault();
        onSelectItemId(eventSequence.nextId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem, eventSequence, handleClose, hasEventSequence, onSelectItemId]);

  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) {
        if (typeof dialogRef.current.close === "function") {
          dialogRef.current.close();
        } else {
          handleClose();
        }
      }
    },
    [handleClose],
  );

  const resolvedMedia = useMemo(
    () => (activeItem ? resolveMedia(activeItem.media) : null),
    [activeItem],
  );

  const chapterAnchor =
    activeItem?.chapterNumber !== undefined
      ? `capitulo-${String(activeItem.chapterNumber).padStart(2, "0")}`
      : null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="archive-lightbox-title"
      aria-modal="true"
      onClick={handleBackdropClick}
    >
      {activeItem && resolvedMedia ? (
        <article className={styles.panel}>
          <header className={styles.topbar}>
            <div className={styles.eventBanner}>
              <span className={styles.eventLabel}>
                {eventSequence?.groupLabel ?? activeItem.eventGroupLabel}
              </span>
              {hasEventSequence && eventSequence ? (
                <span className={styles.eventCounter}>
                  {eventSequence.currentIndex + 1} de {eventSequence.items.length}{" "}
                  neste evento
                </span>
              ) : null}
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              className={styles.closeButton}
              onClick={() => {
                if (
                  dialogRef.current?.open &&
                  typeof dialogRef.current.close === "function"
                ) {
                  dialogRef.current.close();
                } else {
                  handleClose();
                }
              }}
              aria-label="Fechar registro"
            >
              <span>Fechar</span>
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div className={styles.body}>
            <div className={styles.mediaPane}>
              <div className={styles.mediaFrame}>
                <EditorialPlate
                  media={resolvedMedia}
                  alt={activeItem.title}
                  title={activeItem.title}
                  badgeText={activeItem.yearDisplay}
                  variant="lightbox"
                  priority
                />
              </div>

              {hasEventSequence && eventSequence ? (
                <div className={styles.sequenceBar}>
                  <div className={styles.sequenceButtons}>
                    <button
                      type="button"
                      className={styles.navButton}
                      disabled={!eventSequence.prevId}
                      onClick={() => {
                        if (eventSequence.prevId) {
                          onSelectItemId(eventSequence.prevId);
                        }
                      }}
                    >
                      ← Anterior
                    </button>
                    <button
                      type="button"
                      className={styles.navButton}
                      disabled={!eventSequence.nextId}
                      onClick={() => {
                        if (eventSequence.nextId) {
                          onSelectItemId(eventSequence.nextId);
                        }
                      }}
                    >
                      Próxima →
                    </button>
                  </div>
                  <p className={styles.shortcutHint}>
                    Setas ← / → navegam neste evento
                  </p>
                </div>
              ) : null}
            </div>

            <div className={styles.infoPane}>
              <div className={styles.badgesRow}>
                <EpistemicBadge
                  epistemic={activeItem.epistemic}
                  historicalRecord={activeItem.historicalRecord}
                />
              </div>

              <h2 id="archive-lightbox-title" className={styles.title}>
                {activeItem.title}
              </h2>

              <p className={styles.caption}>{activeItem.caption}</p>

              {activeItem.contextNote ? (
                <aside className={styles.contextNote}>
                  <strong>Nota de apuração e contexto</strong>
                  <span>{activeItem.contextNote}</span>
                </aside>
              ) : null}

              <dl className={styles.metaGrid}>
                <div className={styles.metaCard}>
                  <dt className={styles.metaLabel}>Ano / período</dt>
                  <dd className={styles.metaValue}>{activeItem.yearDisplay}</dd>
                </div>
                <div className={styles.metaCard}>
                  <dt className={styles.metaLabel}>Território</dt>
                  <dd className={styles.metaValue}>{activeItem.territory}</dd>
                </div>
                <div className={styles.metaCard}>
                  <dt className={styles.metaLabel}>Categoria</dt>
                  <dd className={styles.metaValue}>{activeItem.category}</dd>
                </div>
                <div className={styles.metaCard}>
                  <dt className={styles.metaLabel}>Iniciativa</dt>
                  <dd className={styles.metaValue}>
                    {projectTitle ?? activeItem.projectSlug}
                  </dd>
                </div>
              </dl>

              <div className={styles.actions}>
                <a
                  className={styles.primaryLink}
                  href={withBasePath(getInitiativeHref(activeItem.projectSlug))}
                >
                  Ver iniciativa: {projectTitle ?? activeItem.projectSlug} →
                </a>
                {chapterAnchor ? (
                  <a
                    className={styles.secondaryLink}
                    href={withBasePath(`/historia/#${chapterAnchor}`)}
                  >
                    Ler no Capítulo{" "}
                    {String(activeItem.chapterNumber).padStart(2, "0")}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      ) : null}
    </dialog>
  );
}
