"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  syncChapterLinksAdmin,
  syncInitiativeRelationsAdmin,
} from "@/lib/supabase/queries";
import type {
  AdminChapterLinksSnapshot,
  ArchiveItemRow,
  HistoryChapterRow,
  InitiativeRow,
} from "@/lib/supabase/types";
import styles from "./AdminPanel.module.css";

interface AdminLinksTabProps {
  chapters: HistoryChapterRow[];
  initiatives: InitiativeRow[];
  archiveItems: ArchiveItemRow[];
  links: AdminChapterLinksSnapshot;
  onSaved: () => Promise<void>;
}

export function AdminLinksTab({
  chapters,
  initiatives,
  archiveItems,
  links,
  onSaved,
}: AdminLinksTabProps) {
  const [selectedChapterNumber, setSelectedChapterNumber] = useState<number>(
    chapters[0]?.number ?? 1,
  );
  const [chapterInitiativeSlugs, setChapterInitiativeSlugs] = useState<
    string[]
  >([]);
  const [chapterArchiveIds, setChapterArchiveIds] = useState<string[]>([]);

  const [selectedSourceSlug, setSelectedSourceSlug] = useState<string>(
    initiatives[0]?.slug ?? "",
  );
  const [relatedSlugs, setRelatedSlugs] = useState<string[]>([]);
  const [initiativeArchiveIds, setInitiativeArchiveIds] = useState<string[]>(
    [],
  );

  const [savingChapter, setSavingChapter] = useState(false);
  const [savingInitiative, setSavingInitiative] = useState(false);
  const [chapterFeedback, setChapterFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [initiativeFeedback, setInitiativeFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const validChapter =
      chapters.find((c) => c.number === selectedChapterNumber) ?? chapters[0];
    if (!validChapter) return;
    if (validChapter.number !== selectedChapterNumber) {
      setSelectedChapterNumber(validChapter.number);
    }

    setChapterInitiativeSlugs(
      links.chapterInitiatives
        .filter((row) => row.chapter_number === validChapter.number)
        .map((row) => row.initiative_slug),
    );
    setChapterArchiveIds(
      links.chapterArchiveItems
        .filter((row) => row.chapter_number === validChapter.number)
        .map((row) => row.archive_id),
    );
  }, [chapters, links, selectedChapterNumber]);

  useEffect(() => {
    const validInitiative =
      initiatives.find((i) => i.slug === selectedSourceSlug) ?? initiatives[0];
    if (!validInitiative) return;
    if (validInitiative.slug !== selectedSourceSlug) {
      setSelectedSourceSlug(validInitiative.slug);
    }

    setRelatedSlugs(
      links.initiativeRelations
        .filter((row) => row.source_slug === validInitiative.slug)
        .map((row) => row.related_slug),
    );
    setInitiativeArchiveIds(
      links.archiveInitiativeLinks
        .filter((row) => row.initiative_slug === validInitiative.slug)
        .map((row) => row.archive_id),
    );
  }, [initiatives, links, selectedSourceSlug]);

  function toggleValue(list: string[], value: string): string[] {
    return list.includes(value)
      ? list.filter((entry) => entry !== value)
      : [...list, value];
  }

  async function handleSaveChapterLinks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingChapter(true);
    setChapterFeedback(null);

    const res = await syncChapterLinksAdmin(
      selectedChapterNumber,
      chapterInitiativeSlugs,
      chapterArchiveIds,
    );

    setSavingChapter(false);
    if (!res.ok) {
      setChapterFeedback({
        type: "error",
        message: res.error ?? "Não foi possível salvar os vínculos do capítulo.",
      });
      return;
    }

    await onSaved();
    setChapterFeedback({
      type: "success",
      message: `Vínculos do Capítulo ${selectedChapterNumber} atualizados e refletidos na leitura ao vivo.`,
    });
  }

  async function handleSaveInitiativeLinks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSourceSlug) return;

    setSavingInitiative(true);
    setInitiativeFeedback(null);

    const res = await syncInitiativeRelationsAdmin(
      selectedSourceSlug,
      relatedSlugs,
      initiativeArchiveIds,
    );

    setSavingInitiative(false);
    if (!res.ok) {
      setInitiativeFeedback({
        type: "error",
        message:
          res.error ?? "Não foi possível salvar os vínculos da iniciativa.",
      });
      return;
    }

    await onSaved();
    setInitiativeFeedback({
      type: "success",
      message: `Relações e vínculos com o Arquivo Vivo de "${selectedSourceSlug}" atualizados na leitura ao vivo.`,
    });
  }

  return (
    <div className={styles.twoCol}>
      <section className={styles.card} aria-label="Vínculos por capítulo">
        <form className={styles.formGrid} onSubmit={handleSaveChapterLinks}>
          <div className={styles.cardHeader}>
            <div>
              <p className="eyebrow">Capítulo ↔ Iniciativas &amp; Acervo</p>
              <h2>Vínculos do capítulo</h2>
            </div>
            <span className={styles.badge}>
              {chapterInitiativeSlugs.length} iniciativas ·{" "}
              {chapterArchiveIds.length} acervo
            </span>
          </div>

          {chapterFeedback ? (
            <div
              role={chapterFeedback.type === "error" ? "alert" : "status"}
              className={`${styles.banner} ${
                chapterFeedback.type === "error"
                  ? styles.bannerError
                  : styles.bannerSuccess
              }`}
            >
              {chapterFeedback.message}
            </div>
          ) : null}

          <div className={styles.field}>
            <label htmlFor="links-chapter-select">Selecionar capítulo</label>
            <select
              id="links-chapter-select"
              className={styles.select}
              value={String(selectedChapterNumber)}
              onChange={(e) => {
                setSelectedChapterNumber(Number(e.target.value));
                setChapterFeedback(null);
              }}
            >
              {chapters.map((chapter) => (
                <option key={chapter.number} value={String(chapter.number)}>
                  Cap. {chapter.code} — {chapter.title}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label>Iniciativas vinculadas ao capítulo</label>
            <div className={styles.checkboxGrid}>
              {initiatives.map((init) => (
                <label
                  key={init.slug}
                  className={styles.checkboxRow}
                  htmlFor={`chap-init-${init.slug}`}
                >
                  <input
                    id={`chap-init-${init.slug}`}
                    type="checkbox"
                    checked={chapterInitiativeSlugs.includes(init.slug)}
                    onChange={() =>
                      setChapterInitiativeSlugs((prev) =>
                        toggleValue(prev, init.slug),
                      )
                    }
                  />
                  <span>
                    <strong>{init.title}</strong>{" "}
                    <span className={styles.muted}>({init.slug})</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label>Itens do Arquivo Vivo vinculados ao capítulo</label>
            <div className={styles.checkboxGrid}>
              {archiveItems.map((item) => (
                <label
                  key={item.id}
                  className={styles.checkboxRow}
                  htmlFor={`chap-arch-${item.id}`}
                >
                  <input
                    id={`chap-arch-${item.id}`}
                    type="checkbox"
                    checked={chapterArchiveIds.includes(item.id)}
                    onChange={() =>
                      setChapterArchiveIds((prev) => toggleValue(prev, item.id))
                    }
                  />
                  <span>
                    <strong>{item.title}</strong>{" "}
                    <span className={styles.muted}>({item.id})</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.actionsRow}>
            <button
              type="submit"
              className={`${styles.btn} ${styles.btnPrimary}`}
              disabled={savingChapter || chapters.length === 0}
            >
              {savingChapter
                ? "Salvando vínculos do capítulo..."
                : "Salvar vínculos do capítulo"}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.card} aria-label="Vínculos por iniciativa">
        <form className={styles.formGrid} onSubmit={handleSaveInitiativeLinks}>
          <div className={styles.cardHeader}>
            <div>
              <p className="eyebrow">Iniciativa ↔ Relacionadas &amp; Acervo</p>
              <h2>Vínculos da iniciativa</h2>
            </div>
            <span className={styles.badge}>
              {relatedSlugs.length} relacionadas · {initiativeArchiveIds.length}{" "}
              acervo
            </span>
          </div>

          {initiativeFeedback ? (
            <div
              role={initiativeFeedback.type === "error" ? "alert" : "status"}
              className={`${styles.banner} ${
                initiativeFeedback.type === "error"
                  ? styles.bannerError
                  : styles.bannerSuccess
              }`}
            >
              {initiativeFeedback.message}
            </div>
          ) : null}

          <div className={styles.field}>
            <label htmlFor="links-initiative-select">
              Selecionar iniciativa de origem
            </label>
            <select
              id="links-initiative-select"
              className={styles.select}
              value={selectedSourceSlug}
              onChange={(e) => {
                setSelectedSourceSlug(e.target.value);
                setInitiativeFeedback(null);
              }}
            >
              {initiatives.map((init) => (
                <option key={init.slug} value={init.slug}>
                  {init.title} ({init.slug})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label>Iniciativas relacionadas</label>
            <div className={styles.checkboxGrid}>
              {initiatives
                .filter((init) => init.slug !== selectedSourceSlug)
                .map((init) => (
                  <label
                    key={init.slug}
                    className={styles.checkboxRow}
                    htmlFor={`rel-init-${init.slug}`}
                  >
                    <input
                      id={`rel-init-${init.slug}`}
                      type="checkbox"
                      checked={relatedSlugs.includes(init.slug)}
                      onChange={() =>
                        setRelatedSlugs((prev) => toggleValue(prev, init.slug))
                      }
                    />
                    <span>
                      <strong>{init.title}</strong>{" "}
                      <span className={styles.muted}>({init.slug})</span>
                    </span>
                  </label>
                ))}
            </div>
          </div>

          <div className={styles.field}>
            <label>
              Registros do Arquivo Vivo vinculados (archive_initiative_links)
            </label>
            <div className={styles.checkboxGrid}>
              {archiveItems.map((item) => (
                <label
                  key={item.id}
                  className={styles.checkboxRow}
                  htmlFor={`init-arch-${item.id}`}
                >
                  <input
                    id={`init-arch-${item.id}`}
                    type="checkbox"
                    checked={initiativeArchiveIds.includes(item.id)}
                    onChange={() =>
                      setInitiativeArchiveIds((prev) =>
                        toggleValue(prev, item.id),
                      )
                    }
                  />
                  <span>
                    <strong>{item.title}</strong>{" "}
                    <span className={styles.muted}>({item.id})</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.actionsRow}>
            <button
              type="submit"
              className={`${styles.btn} ${styles.btnPrimary}`}
              disabled={savingInitiative || initiatives.length === 0}
            >
              {savingInitiative
                ? "Salvando vínculos da iniciativa..."
                : "Salvar vínculos da iniciativa"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
