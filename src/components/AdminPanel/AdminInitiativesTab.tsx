"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type {
  EpistemicLevel,
  InitiativeKind,
  InitiativeSections,
  InitiativeStatus,
  Territory,
} from "@/domain/types";
import { getInitiativeHref } from "@/lib/catalogLive";
import { withBasePath } from "@/lib/basePath";
import {
  deleteInitiativeAdmin,
  slugifyText,
  upsertInitiativeAdmin,
} from "@/lib/supabase/queries";
import type { ApprovalStatus, InitiativeRow } from "@/lib/supabase/types";
import type { ProjectPillar, ShowcaseTag } from "@/types/project";
import styles from "./AdminPanel.module.css";

const KIND_OPTIONS: Array<{ value: InitiativeKind; label: string }> = [
  { value: "projeto", label: "Projeto" },
  { value: "produto", label: "Produto" },
  { value: "evento", label: "Evento" },
  { value: "iniciativa-historica", label: "Iniciativa histórica" },
  { value: "servico-comercial", label: "Serviço comercial" },
];

const PILLAR_OPTIONS: ProjectPillar[] = [
  "Tecnologia",
  "Cultura",
  "Saude",
  "Diversidade",
];

const SHOWCASE_OPTIONS: Array<{ value: ShowcaseTag | ""; label: string }> = [
  { value: "", label: "Sem tag de vitrine" },
  { value: "Festas", label: "Festas" },
  { value: "Arte", label: "Arte" },
  { value: "Saude", label: "Saúde" },
  { value: "Portfolios", label: "Portfólios" },
];

const TERRITORY_OPTIONS: Territory[] = [
  "Bonito-MS",
  "Belo Horizonte-MG",
  "Bonito-MS e Belo Horizonte-MG",
  "Digital",
  "Rede Inspira",
];

const STATUS_OPTIONS: InitiativeStatus[] = [
  "Ativo",
  "Em desenvolvimento",
  "Concluído",
  "Sazonal",
  "Histórico",
  "A confirmar",
];

const EPISTEMIC_OPTIONS: Array<{ value: EpistemicLevel; label: string }> = [
  { value: "fato-comprovado", label: "Fato comprovado" },
  { value: "memoria-relatada", label: "Memória relatada" },
  { value: "hipotese-historica", label: "Hipótese histórica" },
];

const APPROVAL_OPTIONS: Array<{ value: ApprovalStatus; label: string }> = [
  { value: "approved", label: "Aprovada" },
  { value: "pending", label: "Pendente" },
  { value: "rejected", label: "Recusada" },
];

function linesToArray(text: string): string[] | undefined {
  const items = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function arrayToLines(items?: string[]): string {
  return Array.isArray(items) ? items.join("\n") : "";
}

interface AdminInitiativesTabProps {
  initiatives: InitiativeRow[];
  onSaved: () => Promise<void>;
}

export function AdminInitiativesTab({
  initiatives,
  onSaved,
}: AdminInitiativesTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(initiatives.length === 0);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initiatives[0]?.slug ?? "",
  );

  const selectedInitiative = useMemo(
    () =>
      isCreating
        ? null
        : (initiatives.find((item) => item.slug === selectedSlug) ??
          initiatives[0] ??
          null),
    [initiatives, isCreating, selectedSlug],
  );

  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [title, setTitle] = useState("");
  const [eyebrow, setEyebrow] = useState("");
  const [kind, setKind] = useState<InitiativeKind>("projeto");
  const [pillar, setPillar] = useState<ProjectPillar>("Tecnologia");
  const [showcase, setShowcase] = useState<ShowcaseTag | "">("");
  const [territory, setTerritory] = useState<Territory>("Bonito-MS");
  const [yearLabel, setYearLabel] = useState("2026");
  const [status, setStatus] = useState<InitiativeStatus>("Em desenvolvimento");
  const [epistemic, setEpistemic] = useState<EpistemicLevel>("memoria-relatada");
  const [epistemicNote, setEpistemicNote] = useState("");
  const [featuredOnHome, setFeaturedOnHome] = useState(false);
  const [homeOrder, setHomeOrder] = useState("");
  const [externalHref, setExternalHref] = useState("");
  const [stack, setStack] = useState("");
  const [summary, setSummary] = useState("");
  const [coverMediaId, setCoverMediaId] = useState("");
  const [approvalStatus, setApprovalStatus] =
    useState<ApprovalStatus>("approved");
  const [isPublic, setIsPublic] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(100);

  // Sections
  const [secOQueE, setSecOQueE] = useState("");
  const [secPorQueNasceu, setSecPorQueNasceu] = useState("");
  const [secComoFunciona, setSecComoFunciona] = useState("");
  const [secOQueConstruimos, setSecOQueConstruimos] = useState("");
  const [secComoAconteceu, setSecComoAconteceu] = useState("");
  const [secOQueAprendemos, setSecOQueAprendemos] = useState("");
  const [secSituacaoAtual, setSecSituacaoAtual] = useState("");
  const [secProximosPassos, setSecProximosPassos] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isCreating) {
      return;
    }
    if (!selectedInitiative) return;
    setSelectedSlug(selectedInitiative.slug);
    setSlug(selectedInitiative.slug);
    setSlugManuallyEdited(true);
    setTitle(selectedInitiative.title);
    setEyebrow(selectedInitiative.eyebrow);
    setKind(selectedInitiative.kind);
    setPillar(selectedInitiative.pillar);
    setShowcase(selectedInitiative.showcase ?? "");
    setTerritory(selectedInitiative.territory);
    setYearLabel(selectedInitiative.year_label);
    setStatus(selectedInitiative.status);
    setEpistemic(selectedInitiative.epistemic);
    setEpistemicNote(selectedInitiative.epistemic_note ?? "");
    setFeaturedOnHome(selectedInitiative.featured_on_home);
    setHomeOrder(
      selectedInitiative.home_order !== null
        ? String(selectedInitiative.home_order)
        : "",
    );
    setExternalHref(selectedInitiative.external_href ?? "");
    setStack(selectedInitiative.stack ?? "");
    setSummary(selectedInitiative.summary);
    setCoverMediaId(selectedInitiative.cover_media_id ?? "");
    setApprovalStatus(selectedInitiative.approval_status);
    setIsPublic(selectedInitiative.is_public);
    setDisplayOrder(selectedInitiative.display_order);

    const sections = selectedInitiative.sections ?? {};
    setSecOQueE(sections.oQueE ?? "");
    setSecPorQueNasceu(sections.porQueNasceu ?? "");
    setSecComoFunciona(sections.comoFunciona ?? "");
    setSecOQueConstruimos(arrayToLines(sections.oQueConstruimos));
    setSecComoAconteceu(sections.comoAconteceu ?? "");
    setSecOQueAprendemos(arrayToLines(sections.oQueAprendemos));
    setSecSituacaoAtual(sections.situacaoAtual ?? "");
    setSecProximosPassos(arrayToLines(sections.proximosPassos));
  }, [isCreating, selectedInitiative]);

  function startNewInitiative() {
    setIsCreating(true);
    setSlug("");
    setSlugManuallyEdited(false);
    setTitle("");
    setEyebrow("");
    setKind("projeto");
    setPillar("Tecnologia");
    setShowcase("");
    setTerritory("Bonito-MS");
    setYearLabel("2026");
    setStatus("Em desenvolvimento");
    setEpistemic("memoria-relatada");
    setEpistemicNote("");
    setFeaturedOnHome(false);
    setHomeOrder("");
    setExternalHref("");
    setStack("");
    setSummary("");
    setCoverMediaId("");
    setApprovalStatus("approved");
    setIsPublic(true);
    setDisplayOrder(initiatives.length + 1);
    setSecOQueE("");
    setSecPorQueNasceu("");
    setSecComoFunciona("");
    setSecOQueConstruimos("");
    setSecComoAconteceu("");
    setSecOQueAprendemos("");
    setSecSituacaoAtual("");
    setSecProximosPassos("");
    setFeedback(null);
  }

  function handleSelectInitiative(item: InitiativeRow) {
    setIsCreating(false);
    setSelectedSlug(item.slug);
    setFeedback(null);
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (isCreating && !slugManuallyEdited) {
      setSlug(slugifyText(nextTitle));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const resolvedSlug = slugifyText(slug || title);
    if (!resolvedSlug || !title.trim() || !eyebrow.trim() || !summary.trim()) {
      setFeedback({
        type: "error",
        message: "Preencha título, slug, subtítulo editorial e resumo.",
      });
      return;
    }

    const sections: InitiativeSections = {};
    if (secOQueE.trim()) sections.oQueE = secOQueE.trim();
    if (secPorQueNasceu.trim()) sections.porQueNasceu = secPorQueNasceu.trim();
    if (secComoFunciona.trim()) sections.comoFunciona = secComoFunciona.trim();
    const construimos = linesToArray(secOQueConstruimos);
    if (construimos) sections.oQueConstruimos = construimos;
    if (secComoAconteceu.trim()) sections.comoAconteceu = secComoAconteceu.trim();
    const aprendemos = linesToArray(secOQueAprendemos);
    if (aprendemos) sections.oQueAprendemos = aprendemos;
    if (secSituacaoAtual.trim()) sections.situacaoAtual = secSituacaoAtual.trim();
    const passos = linesToArray(secProximosPassos);
    if (passos) sections.proximosPassos = passos;

    const parsedHomeOrder =
      featuredOnHome && homeOrder.trim() !== ""
        ? Number(homeOrder.trim())
        : null;

    setBusy(true);
    setFeedback(null);

    const result = await upsertInitiativeAdmin({
      slug: resolvedSlug,
      title,
      eyebrow,
      kind,
      pillar,
      showcase: showcase || null,
      territory,
      year_label: yearLabel.trim() || "Em apuração",
      status,
      epistemic,
      epistemic_note: epistemicNote.trim() || null,
      featured_on_home: featuredOnHome,
      home_order:
        parsedHomeOrder !== null && Number.isFinite(parsedHomeOrder)
          ? parsedHomeOrder
          : null,
      external_href: externalHref.trim() || null,
      stack: stack.trim() || null,
      summary,
      cover_media_id: coverMediaId.trim() || null,
      sections,
      approval_status: approvalStatus,
      is_public: isPublic,
      display_order: Number.isFinite(displayOrder) ? displayOrder : 100,
    });

    setBusy(false);

    if (result.error || !result.data) {
      setFeedback({
        type: "error",
        message: result.error ?? "Erro ao salvar iniciativa.",
      });
      return;
    }

    setIsCreating(false);
    setSelectedSlug(result.data.slug);
    await onSaved();
    setFeedback({
      type: "success",
      message: `Iniciativa "${result.data.title}" (${result.data.slug}) salva e sincronizada com a leitura ao vivo.`,
    });
  }

  async function handleDelete() {
    if (!selectedInitiative) return;
    setBusy(true);
    setFeedback(null);

    const res = await deleteInitiativeAdmin(selectedInitiative.slug);
    setBusy(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        message: res.error ?? "Não foi possível excluir a iniciativa.",
      });
      return;
    }

    const remaining = initiatives.filter(
      (item) => item.slug !== selectedInitiative.slug,
    );
    if (remaining[0]) {
      setSelectedSlug(remaining[0].slug);
    } else {
      startNewInitiative();
    }

    await onSaved();
    setFeedback({
      type: "success",
      message: `Iniciativa "${selectedInitiative.title}" removida do catálogo.`,
    });
  }

  const filteredInitiatives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return initiatives;
    return initiatives.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.pillar.toLowerCase().includes(q),
    );
  }, [initiatives, searchQuery]);

  return (
    <div className={styles.splitLayout}>
      <section className={styles.card} aria-label="Lista de iniciativas">
        <div className={styles.cardHeader}>
          <h2>Iniciativas</h2>
          <span className={styles.badge}>{initiatives.length} registros</span>
        </div>

        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={startNewInitiative}
        >
          + Nova iniciativa
        </button>

        <div className={styles.field}>
          <label htmlFor="initiative-search">Filtrar iniciativas</label>
          <input
            id="initiative-search"
            className={styles.input}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, slug ou pilar..."
          />
        </div>

        <div className={styles.list}>
          {filteredInitiatives.map((item) => {
            const active = !isCreating && selectedInitiative?.slug === item.slug;
            return (
              <div
                key={item.slug}
                className={`${styles.listItem} ${active ? styles.listItemActive : ""}`}
              >
                <button
                  type="button"
                  className={styles.listButton}
                  aria-current={active ? "true" : undefined}
                  onClick={() => handleSelectInitiative(item)}
                >
                  <span className={styles.itemTitle}>{item.title}</span>
                  <div className={styles.itemMeta}>
                    <span className={styles.badge}>{item.pillar}</span>
                    <span>{item.status}</span>
                    <span>·</span>
                    <span>{item.is_public ? "Pública" : "Oculta"}</span>
                    {item.featured_on_home ? <span>· Destaque</span> : null}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.card} aria-label="Editor de iniciativa">
        <form className={styles.formGrid} onSubmit={handleSubmit}>
          <div className={styles.cardHeader}>
            <div>
              <p className="eyebrow">
                {isCreating
                  ? "Novo registro no catálogo"
                  : `Slug: ${selectedInitiative?.slug ?? ""}`}
              </p>
              <h2>
                {isCreating
                  ? "Criar nova iniciativa"
                  : `Editar: ${selectedInitiative?.title ?? ""}`}
              </h2>
            </div>

            {!isCreating && selectedInitiative ? (
              <a
                className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
                href={withBasePath(getInitiativeHref(selectedInitiative.slug))}
              >
                Abrir ficha pública
              </a>
            ) : null}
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

          <div className={styles.formRow2}>
            <div className={styles.field}>
              <label htmlFor="initiative-title">Título da iniciativa</label>
              <input
                id="initiative-title"
                className={styles.input}
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-slug">Slug (identificador URL)</label>
              <input
                id="initiative-slug"
                className={styles.input}
                type="text"
                required
                readOnly={!isCreating}
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(e.target.value);
                }}
                placeholder="ex.: oficina-cinema-bonito"
              />
            </div>
          </div>

          <div className={styles.formRow2}>
            <div className={styles.field}>
              <label htmlFor="initiative-eyebrow">Subtítulo editorial (eyebrow)</label>
              <input
                id="initiative-eyebrow"
                className={styles.input}
                type="text"
                required
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-year">Ano / período</label>
              <input
                id="initiative-year"
                className={styles.input}
                type="text"
                required
                value={yearLabel}
                onChange={(e) => setYearLabel(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formRow3}>
            <div className={styles.field}>
              <label htmlFor="initiative-kind">Tipo</label>
              <select
                id="initiative-kind"
                className={styles.select}
                value={kind}
                onChange={(e) => setKind(e.target.value as InitiativeKind)}
              >
                {KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-pillar">Pilar</label>
              <select
                id="initiative-pillar"
                className={styles.select}
                value={pillar}
                onChange={(e) => setPillar(e.target.value as ProjectPillar)}
              >
                {PILLAR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-territory">Território</label>
              <select
                id="initiative-territory"
                className={styles.select}
                value={territory}
                onChange={(e) => setTerritory(e.target.value as Territory)}
              >
                {TERRITORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.formRow3}>
            <div className={styles.field}>
              <label htmlFor="initiative-status">Status editorial</label>
              <select
                id="initiative-status"
                className={styles.select}
                value={status}
                onChange={(e) => setStatus(e.target.value as InitiativeStatus)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-epistemic">Nível epistêmico</label>
              <select
                id="initiative-epistemic"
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
              <label htmlFor="initiative-showcase">Tag de vitrine</label>
              <select
                id="initiative-showcase"
                className={styles.select}
                value={showcase}
                onChange={(e) => setShowcase(e.target.value as ShowcaseTag | "")}
              >
                {SHOWCASE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="initiative-summary">Resumo público</label>
            <textarea
              id="initiative-summary"
              className={styles.textarea}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className={styles.formRow3}>
            <div className={styles.field}>
              <label htmlFor="initiative-epistemic-note">Nota epistêmica</label>
              <input
                id="initiative-epistemic-note"
                className={styles.input}
                type="text"
                value={epistemicNote}
                onChange={(e) => setEpistemicNote(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="initiative-external-href">Link externo</label>
              <input
                id="initiative-external-href"
                className={styles.input}
                type="url"
                value={externalHref}
                onChange={(e) => setExternalHref(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="initiative-stack">Stack / ficha técnica</label>
              <input
                id="initiative-stack"
                className={styles.input}
                type="text"
                value={stack}
                onChange={(e) => setStack(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formRow3}>
            <div className={styles.field}>
              <label htmlFor="initiative-approval">Status de aprovação</label>
              <select
                id="initiative-approval"
                className={styles.select}
                value={approvalStatus}
                onChange={(e) =>
                  setApprovalStatus(e.target.value as ApprovalStatus)
                }
              >
                {APPROVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-display-order">Ordem no catálogo</label>
              <input
                id="initiative-display-order"
                className={styles.input}
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value) || 100)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="initiative-home-order">Ordem na Home (opcional)</label>
              <input
                id="initiative-home-order"
                className={styles.input}
                type="number"
                min={1}
                value={homeOrder}
                onChange={(e) => setHomeOrder(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="initiative-cover-media">ID da mídia de capa (Arquivo Vivo)</label>
            <input
              id="initiative-cover-media"
              className={styles.input}
              type="text"
              value={coverMediaId}
              onChange={(e) => setCoverMediaId(e.target.value)}
              placeholder="ex.: arq-festa-inspira-capa"
            />
          </div>

          <div className={styles.formRow2}>
            <label className={styles.checkboxRow} htmlFor="initiative-is-public">
              <input
                id="initiative-is-public"
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>
                <strong>Visível publicamente</strong> — exibe a iniciativa no
                catálogo ao vivo quando aprovada.
              </span>
            </label>

            <label className={styles.checkboxRow} htmlFor="initiative-featured">
              <input
                id="initiative-featured"
                type="checkbox"
                checked={featuredOnHome}
                onChange={(e) => setFeaturedOnHome(e.target.checked)}
              />
              <span>
                <strong>Destacar na página inicial</strong> — prioriza esta
                iniciativa na vitrine da home.
              </span>
            </label>
          </div>

          <fieldset className={styles.cardTint} style={{ padding: "1rem", border: "1.5px solid var(--color-forest)", display: "grid", gap: "0.85rem" }}>
            <legend style={{ padding: "0 0.4rem", fontWeight: 800 }}>
              Seções narrativas da ficha do projeto
            </legend>

            <div className={styles.formRow2}>
              <div className={styles.field}>
                <label htmlFor="sec-oque-e">O que é</label>
                <textarea
                  id="sec-oque-e"
                  className={styles.textarea}
                  value={secOQueE}
                  onChange={(e) => setSecOQueE(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="sec-porque-nasceu">Por que nasceu</label>
                <textarea
                  id="sec-porque-nasceu"
                  className={styles.textarea}
                  value={secPorQueNasceu}
                  onChange={(e) => setSecPorQueNasceu(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formRow2}>
              <div className={styles.field}>
                <label htmlFor="sec-como-funciona">Como funciona</label>
                <textarea
                  id="sec-como-funciona"
                  className={styles.textarea}
                  value={secComoFunciona}
                  onChange={(e) => setSecComoFunciona(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="sec-como-aconteceu">Como aconteceu</label>
                <textarea
                  id="sec-como-aconteceu"
                  className={styles.textarea}
                  value={secComoAconteceu}
                  onChange={(e) => setSecComoAconteceu(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formRow2}>
              <div className={styles.field}>
                <label htmlFor="sec-oque-construimos">
                  O que construímos (um item por linha)
                </label>
                <textarea
                  id="sec-oque-construimos"
                  className={styles.textarea}
                  value={secOQueConstruimos}
                  onChange={(e) => setSecOQueConstruimos(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="sec-oque-aprendemos">
                  O que aprendemos (um item por linha)
                </label>
                <textarea
                  id="sec-oque-aprendemos"
                  className={styles.textarea}
                  value={secOQueAprendemos}
                  onChange={(e) => setSecOQueAprendemos(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formRow2}>
              <div className={styles.field}>
                <label htmlFor="sec-situacao-atual">Situação atual</label>
                <textarea
                  id="sec-situacao-atual"
                  className={styles.textarea}
                  value={secSituacaoAtual}
                  onChange={(e) => setSecSituacaoAtual(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="sec-proximos-passos">
                  Próximos passos (um item por linha)
                </label>
                <textarea
                  id="sec-proximos-passos"
                  className={styles.textarea}
                  value={secProximosPassos}
                  onChange={(e) => setSecProximosPassos(e.target.value)}
                />
              </div>
            </div>
          </fieldset>

          <div className={styles.actionsRow}>
            <button
              type="submit"
              className={`${styles.btn} ${styles.btnPrimary}`}
              disabled={busy}
            >
              {busy
                ? "Salvando iniciativa..."
                : isCreating
                  ? "Criar iniciativa"
                  : "Salvar iniciativa"}
            </button>

            {!isCreating && selectedInitiative ? (
              <button
                type="button"
                className={`${styles.btn} ${styles.btnDanger}`}
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                Excluir iniciativa
              </button>
            ) : null}
          </div>
          {!isCreating && selectedInitiative ? (
            <p className={styles.fieldHint}>
              Por integridade documental, iniciativas com registros vinculados no
              Arquivo Vivo não podem ser excluídas antes de desvincular ou
              remover esses registros.
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
