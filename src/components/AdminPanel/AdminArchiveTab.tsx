"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import type {
  ArchiveCategory,
  ConfirmationDegree,
  EpistemicLevel,
  Territory,
} from "@/domain/types";
import { validateArchiveUploadCandidate } from "@/lib/mediaSanitizer";
import {
  deleteArchiveAdmin,
  slugifyText,
  uploadArchiveAssetAdmin,
  upsertArchiveAdmin,
} from "@/lib/supabase/queries";
import type {
  ArchiveItemRow,
  HistoryChapterRow,
  InitiativeRow,
} from "@/lib/supabase/types";
import styles from "./AdminPanel.module.css";

const TERRITORY_OPTIONS: Territory[] = [
  "Bonito-MS",
  "Belo Horizonte-MG",
  "Bonito-MS e Belo Horizonte-MG",
  "Digital",
  "Rede Inspira",
];

const CATEGORY_OPTIONS: ArchiveCategory[] = [
  "Festa e celebração",
  "Oficina e bastidores",
  "Documento e memória",
  "Encontro e cuidado",
  "Tecnologia e código",
  "Território e natureza",
];

const EPISTEMIC_OPTIONS: Array<{ value: EpistemicLevel; label: string }> = [
  { value: "fato-comprovado", label: "Fato comprovado" },
  { value: "memoria-relatada", label: "Memória relatada" },
  { value: "hipotese-historica", label: "Hipótese histórica" },
];

const CONFIRMATION_OPTIONS: Array<{ value: ConfirmationDegree; label: string }> =
  [
    { value: "confirmado", label: "Confirmado" },
    { value: "parcial", label: "Parcial" },
    { value: "em-apuracao", label: "Em apuração" },
  ];

const ASPECT_OPTIONS: Array<{
  value: "portrait" | "landscape" | "square" | "wide";
  label: string;
}> = [
  { value: "landscape", label: "Paisagem (landscape)" },
  { value: "portrait", label: "Retrato (portrait)" },
  { value: "square", label: "Quadrado (square)" },
  { value: "wide", label: "Panorâmico (wide)" },
];

interface AdminArchiveTabProps {
  archiveItems: ArchiveItemRow[];
  initiatives: InitiativeRow[];
  chapters: HistoryChapterRow[];
  onSaved: () => Promise<void>;
}

export function AdminArchiveTab({
  archiveItems,
  initiatives,
  chapters,
  onSaved,
}: AdminArchiveTabProps) {
  const [mode, setMode] = useState<"upload" | "edit">(
    archiveItems.length === 0 ? "upload" : "upload",
  );
  const [selectedId, setSelectedId] = useState<string>(
    archiveItems[0]?.id ?? "",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const selectedItem = useMemo(
    () =>
      archiveItems.find((item) => item.id === selectedId) ??
      archiveItems[0] ??
      null,
    [archiveItems, selectedId],
  );

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadId, setUploadId] = useState("");
  const [uploadIdEdited, setUploadIdEdited] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadProjectSlug, setUploadProjectSlug] = useState(
    initiatives[0]?.slug ?? "festa-inspira",
  );
  const [uploadEventGroupLabel, setUploadEventGroupLabel] = useState(
    "Acervo curado Inspira",
  );
  const [uploadEventGroupId, setUploadEventGroupId] = useState(
    "acervo-curado-inspira",
  );
  const [uploadYear, setUploadYear] = useState("2026");
  const [uploadYearDisplay, setUploadYearDisplay] = useState("2026");
  const [uploadTerritory, setUploadTerritory] =
    useState<Territory>("Bonito-MS");
  const [uploadCategory, setUploadCategory] =
    useState<ArchiveCategory>("Documento e memória");
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploadContextNote, setUploadContextNote] = useState("");
  const [uploadEpistemic, setUploadEpistemic] =
    useState<EpistemicLevel>("fato-comprovado");
  const [uploadHistoricalRecord, setUploadHistoricalRecord] = useState(true);
  const [uploadChapterNumber, setUploadChapterNumber] = useState<string>("");
  const [uploadAspectHint, setUploadAspectHint] = useState<
    "portrait" | "landscape" | "square" | "wide"
  >("landscape");

  // Guardrails obrigatórios R4
  const [usageAuthorized, setUsageAuthorized] = useState(false);
  const [authorizationNote, setAuthorizationNote] = useState("");
  const [provenance, setProvenance] = useState("");
  const [confirmationDegree, setConfirmationDegree] =
    useState<ConfirmationDegree>("confirmado");
  const [sensitiveContentChecked, setSensitiveContentChecked] = useState(false);

  // Edit existing item state
  const [editTitle, setEditTitle] = useState("");
  const [editProjectSlug, setEditProjectSlug] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editContextNote, setEditContextNote] = useState("");
  const [editYearDisplay, setEditYearDisplay] = useState("");
  const [editTerritory, setEditTerritory] = useState<Territory>("Bonito-MS");
  const [editCategory, setEditCategory] =
    useState<ArchiveCategory>("Documento e memória");
  const [editEpistemic, setEditEpistemic] =
    useState<EpistemicLevel>("fato-comprovado");
  const [editChapterNumber, setEditChapterNumber] = useState<string>("");
  const [editAspectHint, setEditAspectHint] = useState<
    "portrait" | "landscape" | "square" | "wide"
  >("landscape");
  const [editUsageAuthorized, setEditUsageAuthorized] = useState(true);
  const [editAuthorizationNote, setEditAuthorizationNote] = useState("");
  const [editProvenance, setEditProvenance] = useState("");
  const [editConfirmationDegree, setEditConfirmationDegree] =
    useState<ConfirmationDegree>("confirmado");
  const [editExifStripped, setEditExifStripped] = useState(true);
  const [editSensitiveChecked, setEditSensitiveChecked] = useState(true);
  const [editIsPublished, setEditIsPublished] = useState(true);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!uploadProjectSlug && initiatives[0]?.slug) {
      setUploadProjectSlug(initiatives[0].slug);
    }
  }, [initiatives, uploadProjectSlug]);

  useEffect(() => {
    if (!selectedItem) return;
    setEditTitle(selectedItem.title);
    setEditProjectSlug(selectedItem.project_slug);
    setEditCaption(selectedItem.caption);
    setEditContextNote(selectedItem.context_note ?? "");
    setEditYearDisplay(selectedItem.year_display);
    setEditTerritory(selectedItem.territory);
    setEditCategory(selectedItem.category);
    setEditEpistemic(selectedItem.epistemic);
    setEditChapterNumber(
      selectedItem.chapter_number !== null
        ? String(selectedItem.chapter_number)
        : "",
    );
    setEditAspectHint(selectedItem.aspect_hint);
    setEditUsageAuthorized(selectedItem.usage_authorized);
    setEditAuthorizationNote(selectedItem.authorization_note ?? "");
    setEditProvenance(selectedItem.provenance ?? "");
    setEditConfirmationDegree(selectedItem.confirmation_degree);
    setEditExifStripped(selectedItem.exif_stripped);
    setEditSensitiveChecked(selectedItem.sensitive_content_checked);
    setEditIsPublished(selectedItem.is_published);
  }, [selectedItem]);

  function handleSelectExisting(item: ArchiveItemRow) {
    setSelectedId(item.id);
    setMode("edit");
    setFeedback(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setFeedback(null);
  }

  function handleUploadTitleChange(nextTitle: string) {
    setUploadTitle(nextTitle);
    if (!uploadIdEdited) {
      const slugPart = slugifyText(nextTitle);
      setUploadId(slugPart ? `arq-${slugPart}` : "");
    }
  }

  async function handleUploadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!selectedFile) {
      setFeedback({
        type: "error",
        message:
          "Selecione um arquivo JPEG, PNG, WebP ou PDF antes de enviar para o Storage.",
      });
      return;
    }

    const resolvedId =
      slugifyText(uploadId || `arq-${uploadTitle}`) ||
      `arq-item-${Date.now()}`;

    const preValidation = await validateArchiveUploadCandidate({
      file: selectedFile,
      title: uploadTitle,
      caption: uploadCaption,
      contextNote: uploadContextNote,
      usageAuthorized,
      authorizationNote,
      provenance,
      confirmationDegree,
      sensitiveContentChecked,
      epistemic: uploadEpistemic,
    });

    if (!preValidation.ok) {
      setFeedback({
        type: "error",
        message: preValidation.errors.join(" "),
      });
      return;
    }

    const parsedYear =
      uploadYear.trim() && /^\d{4}$/.test(uploadYear.trim())
        ? Number(uploadYear.trim())
        : null;
    const resolvedYearDisplay =
      uploadYearDisplay.trim() ||
      (parsedYear ? String(parsedYear) : "Ano a confirmar");

    setBusy(true);
    const result = await uploadArchiveAssetAdmin({
      file: selectedFile,
      id: resolvedId,
      title: uploadTitle.trim() || selectedFile.name,
      projectSlug: uploadProjectSlug,
      eventGroupId:
        slugifyText(uploadEventGroupId || uploadEventGroupLabel) ||
        "acervo-curado",
      eventGroupLabel: uploadEventGroupLabel.trim() || "Acervo curado Inspira",
      year: parsedYear,
      yearDisplay: resolvedYearDisplay,
      territory: uploadTerritory,
      category: uploadCategory,
      caption: uploadCaption.trim() || uploadTitle.trim(),
      contextNote: uploadContextNote.trim() || undefined,
      epistemic: uploadEpistemic,
      historicalRecord: uploadHistoricalRecord,
      chapterNumber: uploadChapterNumber ? Number(uploadChapterNumber) : null,
      aspectHint: uploadAspectHint,
      usageAuthorized,
      authorizationNote: authorizationNote.trim(),
      provenance: provenance.trim(),
      confirmationDegree,
      sensitiveContentChecked,
      isPublished: true,
      displayOrder: archiveItems.length + 1,
    });
    setBusy(false);

    if (result.error || !result.data) {
      setFeedback({
        type: "error",
        message:
          result.error ??
          "Não foi possível publicar o item no Arquivo Vivo.",
      });
      return;
    }

    setSelectedId(result.data.id);
    setSelectedFile(null);
    setUploadId("");
    setUploadIdEdited(false);
    setUploadTitle("");
    setUploadCaption("");
    setUploadContextNote("");
    setUsageAuthorized(false);
    setAuthorizationNote("");
    setProvenance("");
    setSensitiveContentChecked(false);

    await onSaved();
    setFeedback({
      type: "success",
      message: `Item "${result.data.title}" enviado ao bucket arquivo-vivo (EXIF removido quando imagem) e publicado na leitura ao vivo.`,
    });
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedItem) return;

    if (editIsPublished) {
      if (
        !editUsageAuthorized ||
        editAuthorizationNote.trim().length < 3 ||
        editProvenance.trim().length < 3 ||
        !editSensitiveChecked
      ) {
        setFeedback({
          type: "error",
          message:
            "Para manter o item publicado, confirme autorização de uso, nota de autorização, procedência e declaração anti-dados sensíveis.",
        });
        return;
      }
    }

    setBusy(true);
    setFeedback(null);

    const res = await upsertArchiveAdmin({
      id: selectedItem.id,
      title: editTitle,
      project_slug: editProjectSlug,
      event_group_id: selectedItem.event_group_id,
      event_group_label: selectedItem.event_group_label,
      year: selectedItem.year,
      year_display: editYearDisplay,
      territory: editTerritory,
      category: editCategory,
      caption: editCaption,
      context_note: editContextNote.trim() || null,
      epistemic: editEpistemic,
      historical_record: selectedItem.historical_record,
      chapter_number: editChapterNumber ? Number(editChapterNumber) : null,
      aspect_hint: editAspectHint,
      media: selectedItem.media,
      usage_authorized: editUsageAuthorized,
      authorization_note: editAuthorizationNote.trim() || null,
      provenance: editProvenance.trim() || null,
      confirmation_degree: editConfirmationDegree,
      exif_stripped: editExifStripped,
      sensitive_content_checked: editSensitiveChecked,
      storage_bucket: selectedItem.storage_bucket,
      storage_path: selectedItem.storage_path,
      file_mime_type: selectedItem.file_mime_type,
      is_published: editIsPublished,
      display_order: selectedItem.display_order,
    });

    setBusy(false);

    if (res.error || !res.data) {
      setFeedback({
        type: "error",
        message: res.error ?? "Não foi possível atualizar o registro do acervo.",
      });
      return;
    }

    await onSaved();
    setFeedback({
      type: "success",
      message: `Registro "${res.data.title}" atualizado no Arquivo Vivo.`,
    });
  }

  async function handleDeleteSelected() {
    if (!selectedItem) return;
    setBusy(true);
    setFeedback(null);

    const res = await deleteArchiveAdmin(selectedItem.id);
    setBusy(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        message: res.error ?? "Erro ao remover item do Arquivo Vivo.",
      });
      return;
    }

    setMode("upload");
    await onSaved();
    setFeedback({
      type: "success",
      message: `Item "${selectedItem.title}" excluído do Arquivo Vivo.`,
    });
  }

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return archiveItems;
    return archiveItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.project_slug.toLowerCase().includes(q),
    );
  }, [archiveItems, searchQuery]);

  return (
    <div className={styles.formGrid}>
      <div className={`${styles.banner} ${styles.bannerWarning}`}>
        <strong>
          Política de curadoria, privacidade e remoção automática de EXIF
        </strong>
        <p>
          Formatos aceitos no bucket <code>arquivo-vivo</code>: apenas{" "}
          <strong>JPEG, PNG, WebP</strong> e <strong>PDF</strong> (máx. 10 MB).
          Metadados EXIF e chunks textuais são removidos automaticamente de
          imagens públicas antes do upload. Extensões como{" "}
          <code>.xlsx</code>, <code>.csv</code>, <code>.docx</code> e{" "}
          <code>.eml</code>, bem como listas de convidados, dados financeiros,
          dados clínicos ou formulários preenchidos, são bloqueados.
        </p>
      </div>

      <div className={styles.splitLayout}>
        <section className={styles.card} aria-label="Acervo do Arquivo Vivo">
          <div className={styles.cardHeader}>
            <h2>Acervo ({archiveItems.length})</h2>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSmall}`}
              onClick={() => {
                setMode("upload");
                setFeedback(null);
              }}
            >
              + Novo upload
            </button>
          </div>

          <div className={styles.field}>
            <label htmlFor="archive-search">Filtrar itens do acervo</label>
            <input
              id="archive-search"
              className={styles.input}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, ID ou iniciativa..."
            />
          </div>

          <div className={styles.list}>
            {filteredItems.map((item) => {
              const active = mode === "edit" && selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`${styles.listItem} ${active ? styles.listItemActive : ""}`}
                >
                  <button
                    type="button"
                    className={styles.listButton}
                    aria-current={active ? "true" : undefined}
                    onClick={() => handleSelectExisting(item)}
                  >
                    <span className={styles.itemTitle}>{item.title}</span>
                    <div className={styles.itemMeta}>
                      <span className={styles.badge}>{item.year_display}</span>
                      <span>{item.project_slug}</span>
                      <span>·</span>
                      <span>
                        {item.is_published ? "Publicado" : "Oculto"}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section
          className={styles.card}
          aria-label={
            mode === "upload"
              ? "Novo upload para o Arquivo Vivo"
              : "Editar item do Arquivo Vivo"
          }
        >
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

          {mode === "upload" ? (
            <form className={styles.formGrid} onSubmit={handleUploadSubmit}>
              <div className={styles.cardHeader}>
                <div>
                  <p className="eyebrow">Supabase Storage · bucket arquivo-vivo</p>
                  <h2>Enviar foto ou PDF para o Arquivo Vivo</h2>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-file-input">
                  Arquivo (JPEG, PNG, WebP ou PDF)
                </label>
                <input
                  id="archive-file-input"
                  className={styles.input}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                />
                {selectedFile ? (
                  <span className={styles.fieldHint}>
                    Selecionado: {selectedFile.name} (
                    {Math.max(1, Math.round(selectedFile.size / 1024))} KB)
                  </span>
                ) : null}
              </div>

              <div className={styles.formRow2}>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-title">Título do registro</label>
                  <input
                    id="archive-upload-title"
                    className={styles.input}
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => handleUploadTitleChange(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-id">ID único do acervo</label>
                  <input
                    id="archive-upload-id"
                    className={styles.input}
                    type="text"
                    required
                    value={uploadId}
                    onChange={(e) => {
                      setUploadIdEdited(true);
                      setUploadId(e.target.value);
                    }}
                    placeholder="ex.: arq-oficina-bonito-2026"
                  />
                </div>
              </div>

              <div className={styles.formRow3}>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-project">
                    Iniciativa principal
                  </label>
                  <select
                    id="archive-upload-project"
                    className={styles.select}
                    value={uploadProjectSlug}
                    onChange={(e) => setUploadProjectSlug(e.target.value)}
                  >
                    {initiatives.map((init) => (
                      <option key={init.slug} value={init.slug}>
                        {init.title} ({init.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="archive-upload-territory">Território</label>
                  <select
                    id="archive-upload-territory"
                    className={styles.select}
                    value={uploadTerritory}
                    onChange={(e) =>
                      setUploadTerritory(e.target.value as Territory)
                    }
                  >
                    {TERRITORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="archive-upload-category">Categoria</label>
                  <select
                    id="archive-upload-category"
                    className={styles.select}
                    value={uploadCategory}
                    onChange={(e) =>
                      setUploadCategory(e.target.value as ArchiveCategory)
                    }
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formRow3}>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-year">Ano numérico</label>
                  <input
                    id="archive-upload-year"
                    className={styles.input}
                    type="text"
                    value={uploadYear}
                    onChange={(e) => {
                      setUploadYear(e.target.value);
                      if (/^\d{4}$/.test(e.target.value.trim())) {
                        setUploadYearDisplay(e.target.value.trim());
                      }
                    }}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-year-display">
                    Exibição do ano
                  </label>
                  <input
                    id="archive-upload-year-display"
                    className={styles.input}
                    type="text"
                    required
                    value={uploadYearDisplay}
                    onChange={(e) => setUploadYearDisplay(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-aspect">Proporção</label>
                  <select
                    id="archive-upload-aspect"
                    className={styles.select}
                    value={uploadAspectHint}
                    onChange={(e) =>
                      setUploadAspectHint(
                        e.target.value as
                          | "portrait"
                          | "landscape"
                          | "square"
                          | "wide",
                      )
                    }
                  >
                    {ASPECT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-group-label">
                    Grupo / bloco de evento
                  </label>
                  <input
                    id="archive-upload-group-label"
                    className={styles.input}
                    type="text"
                    required
                    value={uploadEventGroupLabel}
                    onChange={(e) => {
                      setUploadEventGroupLabel(e.target.value);
                      setUploadEventGroupId(slugifyText(e.target.value));
                    }}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-chapter">
                    Capítulo vinculado (opcional)
                  </label>
                  <select
                    id="archive-upload-chapter"
                    className={styles.select}
                    value={uploadChapterNumber}
                    onChange={(e) => setUploadChapterNumber(e.target.value)}
                  >
                    <option value="">Sem capítulo direto</option>
                    {chapters.map((chap) => (
                      <option key={chap.number} value={String(chap.number)}>
                        Cap. {chap.code} — {chap.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-upload-caption">Legenda editorial</label>
                <textarea
                  id="archive-upload-caption"
                  className={styles.textarea}
                  required
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-upload-context">
                  Nota de contexto (opcional)
                </label>
                <input
                  id="archive-upload-context"
                  className={styles.input}
                  type="text"
                  value={uploadContextNote}
                  onChange={(e) => setUploadContextNote(e.target.value)}
                />
              </div>

              <div className={styles.formRow2}>
                <div className={styles.field}>
                  <label htmlFor="archive-upload-epistemic">
                    Nível epistêmico
                  </label>
                  <select
                    id="archive-upload-epistemic"
                    className={styles.select}
                    value={uploadEpistemic}
                    onChange={(e) =>
                      setUploadEpistemic(e.target.value as EpistemicLevel)
                    }
                  >
                    {EPISTEMIC_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-upload-historical"
                >
                  <input
                    id="archive-upload-historical"
                    type="checkbox"
                    checked={uploadHistoricalRecord}
                    onChange={(e) =>
                      setUploadHistoricalRecord(e.target.checked)
                    }
                  />
                  <span>Marcar como registro histórico</span>
                </label>
              </div>

              <fieldset
                className={styles.cardTint}
                style={{
                  padding: "1rem",
                  border: "2px solid var(--color-forest)",
                  display: "grid",
                  gap: "0.85rem",
                }}
              >
                <legend style={{ padding: "0 0.4rem", fontWeight: 800 }}>
                  Curadoria obrigatória antes da publicação (R4)
                </legend>

                <div className={styles.formRow2}>
                  <div className={styles.field}>
                    <label htmlFor="archive-provenance">
                      Procedência do registro
                    </label>
                    <input
                      id="archive-provenance"
                      className={styles.input}
                      type="text"
                      required
                      value={provenance}
                      onChange={(e) => setProvenance(e.target.value)}
                      placeholder="Ex.: Acervo da organização do Carnabóia em Bonito-MS"
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="archive-confirmation-degree">
                      Grau de confirmação histórica
                    </label>
                    <select
                      id="archive-confirmation-degree"
                      className={styles.select}
                      value={confirmationDegree}
                      onChange={(e) =>
                        setConfirmationDegree(
                          e.target.value as ConfirmationDegree,
                        )
                      }
                    >
                      {CONFIRMATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="archive-authorization-note">
                    Nota de autorização de uso
                  </label>
                  <input
                    id="archive-authorization-note"
                    className={styles.input}
                    type="text"
                    required
                    value={authorizationNote}
                    onChange={(e) => setAuthorizationNote(e.target.value)}
                    placeholder="Ex.: Autorização de imagem registrada pelos participantes em oficina aberta"
                  />
                </div>

                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-usage-authorized"
                >
                  <input
                    id="archive-usage-authorized"
                    type="checkbox"
                    checked={usageAuthorized}
                    onChange={(e) => setUsageAuthorized(e.target.checked)}
                  />
                  <span>
                    <strong>Autorização de uso confirmada</strong> — declaro
                    que o coletivo possui autorização para publicar este item no
                    Arquivo Vivo.
                  </span>
                </label>

                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-sensitive-checked"
                >
                  <input
                    id="archive-sensitive-checked"
                    type="checkbox"
                    checked={sensitiveContentChecked}
                    onChange={(e) =>
                      setSensitiveContentChecked(e.target.checked)
                    }
                  />
                  <span>
                    <strong>Declaração anti-dados sensíveis</strong> — confirmo
                    que este arquivo NÃO é planilha de convidados, dado
                    financeiro, dado clínico nem formulário preenchido.
                  </span>
                </label>
              </fieldset>

              <div className={styles.actionsRow}>
                <button
                  type="submit"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  disabled={busy}
                >
                  {busy
                    ? "Sanitizando EXIF e enviando..."
                    : "Enviar e publicar no Arquivo Vivo"}
                </button>
              </div>
            </form>
          ) : selectedItem ? (
            <form className={styles.formGrid} onSubmit={handleEditSubmit}>
              <div className={styles.cardHeader}>
                <div>
                  <p className="eyebrow">Registro {selectedItem.id}</p>
                  <h2>Editar item: {selectedItem.title}</h2>
                </div>
                <span
                  className={`${styles.badge} ${
                    editIsPublished ? styles.badgeLime : styles.badgeMustard
                  }`}
                >
                  {editIsPublished ? "Publicado" : "Oculto"}
                </span>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-title">Título</label>
                  <input
                    id="archive-edit-title"
                    className={styles.input}
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-project">Iniciativa</label>
                  <select
                    id="archive-edit-project"
                    className={styles.select}
                    value={editProjectSlug}
                    onChange={(e) => setEditProjectSlug(e.target.value)}
                  >
                    {initiatives.map((init) => (
                      <option key={init.slug} value={init.slug}>
                        {init.title} ({init.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formRow3}>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-year">Exibição do ano</label>
                  <input
                    id="archive-edit-year"
                    className={styles.input}
                    type="text"
                    required
                    value={editYearDisplay}
                    onChange={(e) => setEditYearDisplay(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-territory">Território</label>
                  <select
                    id="archive-edit-territory"
                    className={styles.select}
                    value={editTerritory}
                    onChange={(e) =>
                      setEditTerritory(e.target.value as Territory)
                    }
                  >
                    {TERRITORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-category">Categoria</label>
                  <select
                    id="archive-edit-category"
                    className={styles.select}
                    value={editCategory}
                    onChange={(e) =>
                      setEditCategory(e.target.value as ArchiveCategory)
                    }
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formRow3}>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-epistemic">Nível epistêmico</label>
                  <select
                    id="archive-edit-epistemic"
                    className={styles.select}
                    value={editEpistemic}
                    onChange={(e) =>
                      setEditEpistemic(e.target.value as EpistemicLevel)
                    }
                  >
                    {EPISTEMIC_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-chapter">Capítulo</label>
                  <select
                    id="archive-edit-chapter"
                    className={styles.select}
                    value={editChapterNumber}
                    onChange={(e) => setEditChapterNumber(e.target.value)}
                  >
                    <option value="">Sem capítulo</option>
                    {chapters.map((chap) => (
                      <option key={chap.number} value={String(chap.number)}>
                        Cap. {chap.code} — {chap.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-aspect">Proporção</label>
                  <select
                    id="archive-edit-aspect"
                    className={styles.select}
                    value={editAspectHint}
                    onChange={(e) =>
                      setEditAspectHint(
                        e.target.value as
                          | "portrait"
                          | "landscape"
                          | "square"
                          | "wide",
                      )
                    }
                  >
                    {ASPECT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-edit-caption">Legenda</label>
                <textarea
                  id="archive-edit-caption"
                  className={styles.textarea}
                  required
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-edit-context">Nota de contexto</label>
                <input
                  id="archive-edit-context"
                  className={styles.input}
                  type="text"
                  value={editContextNote}
                  onChange={(e) => setEditContextNote(e.target.value)}
                />
              </div>

              <div className={styles.formRow2}>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-provenance">Procedência</label>
                  <input
                    id="archive-edit-provenance"
                    className={styles.input}
                    type="text"
                    value={editProvenance}
                    onChange={(e) => setEditProvenance(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="archive-edit-confirmation">
                    Grau de confirmação
                  </label>
                  <select
                    id="archive-edit-confirmation"
                    className={styles.select}
                    value={editConfirmationDegree}
                    onChange={(e) =>
                      setEditConfirmationDegree(
                        e.target.value as ConfirmationDegree,
                      )
                    }
                  >
                    {CONFIRMATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="archive-edit-auth-note">
                  Nota de autorização de uso
                </label>
                <input
                  id="archive-edit-auth-note"
                  className={styles.input}
                  type="text"
                  value={editAuthorizationNote}
                  onChange={(e) => setEditAuthorizationNote(e.target.value)}
                />
              </div>

              <div className={styles.formRow2}>
                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-edit-usage-authorized"
                >
                  <input
                    id="archive-edit-usage-authorized"
                    type="checkbox"
                    checked={editUsageAuthorized}
                    onChange={(e) => setEditUsageAuthorized(e.target.checked)}
                  />
                  <span>Autorização de uso confirmada</span>
                </label>

                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-edit-sensitive-checked"
                >
                  <input
                    id="archive-edit-sensitive-checked"
                    type="checkbox"
                    checked={editSensitiveChecked}
                    onChange={(e) => setEditSensitiveChecked(e.target.checked)}
                  />
                  <span>Verificado sem dados sensíveis</span>
                </label>
              </div>

              <div className={styles.formRow2}>
                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-edit-exif-stripped"
                >
                  <input
                    id="archive-edit-exif-stripped"
                    type="checkbox"
                    checked={editExifStripped}
                    onChange={(e) => setEditExifStripped(e.target.checked)}
                  />
                  <span>EXIF sanitizado / representação segura</span>
                </label>

                <label
                  className={styles.checkboxRow}
                  htmlFor="archive-edit-published"
                >
                  <input
                    id="archive-edit-published"
                    type="checkbox"
                    checked={editIsPublished}
                    onChange={(e) => setEditIsPublished(e.target.checked)}
                  />
                  <span>Publicado no Arquivo Vivo</span>
                </label>
              </div>

              <div className={styles.actionsRow}>
                <button
                  type="submit"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  disabled={busy}
                >
                  {busy ? "Salvando alterações..." : "Salvar item do acervo"}
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger}`}
                  disabled={busy}
                  onClick={() => void handleDeleteSelected()}
                >
                  Excluir item
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
}
