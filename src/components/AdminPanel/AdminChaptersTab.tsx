"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { EpistemicLevel } from "@/domain/types";
import { upsertChapterAdmin } from "@/lib/supabase/queries";
import type { HistoryChapterRow } from "@/lib/supabase/types";
import styles from "./AdminPanel.module.css";

const EPISTEMIC_OPTIONS: Array<{ value: EpistemicLevel; label: string }> = [
  { value: "fato-comprovado", label: "Fato comprovado" },
  { value: "memoria-relatada", label: "Memória relatada" },
  { value: "hipotese-historica", label: "Hipótese histórica" },
];

interface AdminChaptersTabProps {
  chapters: HistoryChapterRow[];
  onSaved: () => Promise<void>;
}

export function AdminChaptersTab({ chapters, onSaved }: AdminChaptersTabProps) {
  const [selectedNumber, setSelectedNumber] = useState<number>(
    chapters[0]?.number ?? 1,
  );
  const selectedChapter =
    chapters.find((chapter) => chapter.number === selectedNumber) ??
    chapters[0] ??
    null;

  const [title, setTitle] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [timelineMark, setTimelineMark] = useState("");
  const [summary, setSummary] = useState("");
  const [narrativeText, setNarrativeText] = useState("");
  const [epistemic, setEpistemic] = useState<EpistemicLevel>("memoria-relatada");
  const [epistemicNote, setEpistemicNote] = useState("");
  const [published, setPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedChapter) return;
    setSelectedNumber(selectedChapter.number);
    setTitle(selectedChapter.title);
    setPeriodLabel(selectedChapter.period_label);
    setTimelineMark(selectedChapter.timeline_mark);
    setSummary(selectedChapter.summary);
    setNarrativeText((selectedChapter.narrative ?? []).join("\n\n"));
    setEpistemic(selectedChapter.epistemic);
    setEpistemicNote(selectedChapter.epistemic_note ?? "");
    setPublished(selectedChapter.published);
    setSortOrder(selectedChapter.sort_order);
  }, [selectedChapter]);

  function handleSelectChapter(chapter: HistoryChapterRow) {
    setSelectedNumber(chapter.number);
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedChapter) return;

    setSaving(true);
    setFeedback(null);

    const paragraphs = narrativeText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    const result = await upsertChapterAdmin({
      number: selectedChapter.number,
      code: selectedChapter.code,
      anchor_id: selectedChapter.anchor_id,
      title,
      period_label: periodLabel,
      timeline_mark: timelineMark,
      summary,
      narrative: paragraphs,
      epistemic,
      epistemic_note: epistemicNote.trim() || null,
      published,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : selectedChapter.number,
    });

    setSaving(false);

    if (result.error || !result.data) {
      setFeedback({
        type: "error",
        message:
          result.error ?? "Não foi possível salvar as alterações do capítulo.",
      });
      return;
    }

    await onSaved();
    setFeedback({
      type: "success",
      message: `Capítulo ${result.data.code} ("${result.data.title}") salvo e refletido na leitura ao vivo.`,
    });
  }

  if (chapters.length === 0) {
    return (
      <div className={styles.banner}>
        <strong>Nenhum capítulo encontrado no Supabase.</strong>
        <p>
          Aplique a migração de seed inicial para editar os 7 capítulos da linha
          do tempo de /historia/.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.splitLayout}>
      <section className={styles.card} aria-label="Lista de capítulos">
        <div className={styles.cardHeader}>
          <h2>Capítulos da história</h2>
          <span className={styles.badge}>{chapters.length} capítulos</span>
        </div>
        <p className={styles.muted}>
          Selecione um capítulo para editar narrativa, período e rigor
          epistêmico exibidos em /historia/.
        </p>

        <div className={styles.list}>
          {chapters.map((chapter) => {
            const active = selectedChapter?.number === chapter.number;
            return (
              <div
                key={chapter.number}
                className={`${styles.listItem} ${active ? styles.listItemActive : ""}`}
              >
                <button
                  type="button"
                  className={styles.listButton}
                  aria-current={active ? "true" : undefined}
                  onClick={() => handleSelectChapter(chapter)}
                >
                  <div className={styles.itemMeta}>
                    <span className={styles.badge}>Cap. {chapter.code}</span>
                    <span>{chapter.period_label}</span>
                  </div>
                  <span className={styles.itemTitle}>{chapter.title}</span>
                  <div className={styles.itemMeta}>
                    <span>{chapter.published ? "Publicado" : "Oculto"}</span>
                    <span>·</span>
                    <span>{chapter.epistemic}</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.card} aria-label="Editor de capítulo">
        {selectedChapter ? (
          <form className={styles.formGrid} onSubmit={handleSubmit}>
            <div className={styles.cardHeader}>
              <div>
                <p className="eyebrow">
                  Capítulo {selectedChapter.code} · #{selectedChapter.anchor_id}
                </p>
                <h2>Editar capítulo {selectedChapter.code}</h2>
              </div>
              <span
                className={`${styles.badge} ${
                  published ? styles.badgeLime : styles.badgeMustard
                }`}
              >
                {published ? "Publicado" : "Rascunho oculto"}
              </span>
            </div>

            {feedback ? (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`${styles.banner} ${
                  feedback.type === "error"
                    ? styles.bannerError
                    : styles.bannerSuccess
                }`}
              >
                {feedback.message}
              </div>
            ) : null}

            <div className={styles.field}>
              <label htmlFor="chapter-title">Título do capítulo</label>
              <input
                id="chapter-title"
                className={styles.input}
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className={styles.formRow3}>
              <div className={styles.field}>
                <label htmlFor="chapter-period">Período</label>
                <input
                  id="chapter-period"
                  className={styles.input}
                  type="text"
                  required
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="chapter-mark">Marca na linha do tempo</label>
                <input
                  id="chapter-mark"
                  className={styles.input}
                  type="text"
                  required
                  value={timelineMark}
                  onChange={(e) => setTimelineMark(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="chapter-order">Ordem de exibição</label>
                <input
                  id="chapter-order"
                  className={styles.input}
                  type="number"
                  min={1}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="chapter-summary">Resumo editorial</label>
              <textarea
                id="chapter-summary"
                className={styles.textarea}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="chapter-narrative">
                Parágrafos da narrativa (um por linha)
              </label>
              <textarea
                id="chapter-narrative"
                className={styles.textarea}
                rows={6}
                value={narrativeText}
                onChange={(e) => setNarrativeText(e.target.value)}
              />
              <span className={styles.fieldHint}>
                Separe os parágrafos com quebras de linha. Linhas vazias serão
                ignoradas.
              </span>
            </div>

            <div className={styles.formRow2}>
              <div className={styles.field}>
                <label htmlFor="chapter-epistemic">Nível epistêmico</label>
                <select
                  id="chapter-epistemic"
                  className={styles.select}
                  value={epistemic}
                  onChange={(e) => setEpistemic(e.target.value as EpistemicLevel)}
                >
                  {EPISTEMIC_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="chapter-epistemic-note">
                  Nota documental / epistêmica
                </label>
                <input
                  id="chapter-epistemic-note"
                  className={styles.input}
                  type="text"
                  value={epistemicNote}
                  onChange={(e) => setEpistemicNote(e.target.value)}
                  placeholder="Ex.: Registro confirmado em acervo ou relato oral"
                />
              </div>
            </div>

            <label className={styles.checkboxRow} htmlFor="chapter-published">
              <input
                id="chapter-published"
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
              />
              <span>
                <strong>Capítulo publicado em /historia/</strong> — desmarque
                apenas para ocultar temporariamente da leitura pública.
              </span>
            </label>

            <div className={styles.actionsRow}>
              <button
                type="submit"
                className={`${styles.btn} ${styles.btnPrimary}`}
                disabled={saving}
              >
                {saving ? "Salvando capítulo..." : "Salvar capítulo"}
              </button>
            </div>
          </form>
        ) : null}
      </section>
    </div>
  );
}
