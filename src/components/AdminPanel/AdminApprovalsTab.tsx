"use client";

import { useState } from "react";
import { getInitiativeHref } from "@/lib/catalogLive";
import { withBasePath } from "@/lib/basePath";
import {
  approveInitiativeSubmissionAdmin,
  rejectInitiativeSubmissionAdmin,
  reviewRegistrationAdmin,
} from "@/lib/supabase/queries";
import type {
  ApprovalStatus,
  InitiativeSubmissionRow,
  MemberRegistrationRow,
} from "@/lib/supabase/types";
import styles from "./AdminPanel.module.css";

interface AdminApprovalsTabProps {
  submissions: InitiativeSubmissionRow[];
  registrations: MemberRegistrationRow[];
  onSubmissionApproved: () => Promise<void>;
  onUpdated: () => Promise<void>;
}

function statusLabel(status: ApprovalStatus): string {
  if (status === "approved") return "Aprovado";
  if (status === "rejected") return "Recusado";
  return "Pendente";
}

function statusBadgeClass(status: ApprovalStatus): string {
  if (status === "approved") return styles.badgeLime;
  if (status === "rejected") return styles.badgeOrange;
  return styles.badgeMustard;
}

export function AdminApprovalsTab({
  submissions,
  registrations,
  onSubmissionApproved,
  onUpdated,
}: AdminApprovalsTabProps) {
  const [submissionNotes, setSubmissionNotes] = useState<
    Record<string, string>
  >({});
  const [registrationNotes, setRegistrationNotes] = useState<
    Record<string, string>
  >({});
  const [showAllReviewed, setShowAllReviewed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    approvedSlug?: string;
  } | null>(null);

  const visibleSubmissions = showAllReviewed
    ? submissions
    : submissions.filter((item) => item.status === "pending");

  const visibleRegistrations = showAllReviewed
    ? registrations
    : registrations.filter((item) => item.status === "pending");

  const pendingSubCount = submissions.filter(
    (s) => s.status === "pending",
  ).length;
  const pendingRegCount = registrations.filter(
    (r) => r.status === "pending",
  ).length;

  async function handleApproveSubmission(item: InitiativeSubmissionRow) {
    setBusyId(item.id);
    setFeedback(null);

    const notes = submissionNotes[item.id] ?? item.admin_notes ?? undefined;
    const res = await approveInitiativeSubmissionAdmin(item.id, notes);

    setBusyId(null);
    if (res.error) {
      setFeedback({
        type: "error",
        message: res.error,
      });
      return;
    }

    await onSubmissionApproved();
    const publishedSlug = res.data ?? item.proposed_slug;
    setFeedback({
      type: "success",
      message: `Iniciativa "${item.title}" aprovada, publicada no catálogo público (${publishedSlug}) e refletida na leitura ao vivo.`,
      approvedSlug: publishedSlug,
    });
  }

  async function handleRejectSubmission(item: InitiativeSubmissionRow) {
    setBusyId(item.id);
    setFeedback(null);

    const notes = submissionNotes[item.id] ?? item.admin_notes ?? undefined;
    const res = await rejectInitiativeSubmissionAdmin(item.id, notes);

    setBusyId(null);
    if (res.error) {
      setFeedback({
        type: "error",
        message: res.error,
      });
      return;
    }

    await onUpdated();
    setFeedback({
      type: "success",
      message: `Proposta de iniciativa "${item.title}" marcada como recusada (não publicada).`,
    });
  }

  async function handleReviewRegistration(
    item: MemberRegistrationRow,
    decision: "approved" | "rejected",
  ) {
    setBusyId(item.id);
    setFeedback(null);

    const notes = registrationNotes[item.id] ?? item.admin_notes ?? undefined;
    const res = await reviewRegistrationAdmin(item.id, decision, notes);

    setBusyId(null);
    if (res.error) {
      setFeedback({
        type: "error",
        message: res.error,
      });
      return;
    }

    await onUpdated();
    setFeedback({
      type: "success",
      message:
        decision === "approved"
          ? `Pedido de ${item.full_name} aprovado. Os dados pessoais permanecem estritamente privados entre o membro e administradores.`
          : `Pedido de ${item.full_name} marcado como recusado.`,
    });
  }

  return (
    <div className={styles.formGrid}>
      <div className={styles.cardHeader}>
        <div className={styles.actionsRow}>
          <span className={`${styles.badge} ${styles.badgeMustard}`}>
            {pendingSubCount} iniciativas pendentes
          </span>
          <span className={`${styles.badge} ${styles.badgePink}`}>
            {pendingRegCount} inscrições/interesses pendentes
          </span>
        </div>

        <label
          className={styles.checkboxRow}
          htmlFor="approvals-show-reviewed"
          style={{ padding: "0.45rem 0.75rem" }}
        >
          <input
            id="approvals-show-reviewed"
            type="checkbox"
            checked={showAllReviewed}
            onChange={(e) => setShowAllReviewed(e.target.checked)}
          />
          <span>Mostrar também pedidos já avaliados</span>
        </label>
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
          <p>{feedback.message}</p>
          {feedback.approvedSlug ? (
            <p>
              <a
                href={withBasePath(getInitiativeHref(feedback.approvedSlug))}
                style={{ fontWeight: 800, textDecoration: "underline" }}
              >
                Abrir ficha pública de {feedback.approvedSlug}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      <div className={styles.twoCol}>
        <section
          className={styles.card}
          aria-label="Submissões de iniciativas de membros"
        >
          <div className={styles.cardHeader}>
            <div>
              <p className="eyebrow">Publicação no catálogo público</p>
              <h2>Novas iniciativas propostas</h2>
            </div>
          </div>
          <p className={styles.muted}>
            Ao aprovar, a iniciativa entra no catálogo público e aciona a
            atualização imediata da leitura ao vivo.
          </p>

          {visibleSubmissions.length === 0 ? (
            <div className={styles.detailBlock}>
              Nenhuma submissão de iniciativa pendente no momento.
            </div>
          ) : (
            <div className={styles.list}>
              {visibleSubmissions.map((sub) => (
                <article key={sub.id} className={styles.listItem}>
                  <div className={styles.cardHeader}>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>
                      {sub.title}
                    </h3>
                    <span
                      className={`${styles.badge} ${statusBadgeClass(sub.status)}`}
                    >
                      {statusLabel(sub.status)}
                    </span>
                  </div>

                  <div className={styles.itemMeta}>
                    <span>Slug: {sub.proposed_slug}</span>
                    <span>·</span>
                    <span>{sub.pillar}</span>
                    <span>·</span>
                    <span>{sub.territory}</span>
                    <span>·</span>
                    <span>{sub.year_label}</span>
                  </div>

                  <div className={styles.detailBlock}>
                    <p>
                      <strong>Subtítulo:</strong> {sub.eyebrow}
                    </p>
                    <p>
                      <strong>Resumo:</strong> {sub.summary}
                    </p>
                    <p>
                      <strong>Nível epistêmico:</strong> {sub.epistemic} ·{" "}
                      <strong>Status proposto:</strong> {sub.proposed_status}
                    </p>
                    {sub.stack ? (
                      <p>
                        <strong>Stack:</strong> {sub.stack}
                      </p>
                    ) : null}
                    {sub.external_href ? (
                      <p>
                        <strong>Link externo:</strong> {sub.external_href}
                      </p>
                    ) : null}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`sub-notes-${sub.id}`}>
                      Observações da moderação (opcional)
                    </label>
                    <textarea
                      id={`sub-notes-${sub.id}`}
                      className={styles.textarea}
                      rows={2}
                      value={submissionNotes[sub.id] ?? sub.admin_notes ?? ""}
                      onChange={(e) =>
                        setSubmissionNotes((prev) => ({
                          ...prev,
                          [sub.id]: e.target.value,
                        }))
                      }
                      placeholder="Anotação para o histórico do membro..."
                    />
                  </div>

                  {sub.status === "pending" ? (
                    <div className={styles.actionsRow}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary}`}
                        disabled={busyId === sub.id}
                        onClick={() => void handleApproveSubmission(sub)}
                      >
                        {busyId === sub.id
                          ? "Processando..."
                          : "Aprovar e publicar iniciativa"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnDanger}`}
                        disabled={busyId === sub.id}
                        onClick={() => void handleRejectSubmission(sub)}
                      >
                        Recusar iniciativa
                      </button>
                    </div>
                  ) : sub.approved_initiative_slug ? (
                    <p className={styles.muted}>
                      Publicada como{" "}
                      <a
                        href={withBasePath(
                          getInitiativeHref(sub.approved_initiative_slug),
                        )}
                        style={{ fontWeight: 800, textDecoration: "underline" }}
                      >
                        {sub.approved_initiative_slug}
                      </a>
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>

        <section
          className={styles.card}
          aria-label="Inscrições e interesses privados"
        >
          <div className={styles.cardHeader}>
            <div>
              <p className="eyebrow">Registro restrito</p>
              <h2>Inscrições e manifestações de interesse</h2>
            </div>
          </div>

          <div className={`${styles.banner} ${styles.bannerWarning}`}>
            <strong>Dados pessoais estritamente privados</strong>
            <p>
              Estes registros pertencem apenas ao membro solicitante e aos
              administradores. Aprovar uma inscrição ou manifestação de interesse
              nunca publica dados pessoais no site.
            </p>
          </div>

          {visibleRegistrations.length === 0 ? (
            <div className={styles.detailBlock}>
              Nenhuma inscrição ou manifestação de interesse pendente no
              momento.
            </div>
          ) : (
            <div className={styles.list}>
              {visibleRegistrations.map((reg) => (
                <article key={reg.id} className={styles.listItem}>
                  <div className={styles.cardHeader}>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>
                      {reg.full_name}
                    </h3>
                    <span
                      className={`${styles.badge} ${statusBadgeClass(reg.status)}`}
                    >
                      {statusLabel(reg.status)}
                    </span>
                  </div>

                  <div className={styles.itemMeta}>
                    <span className={styles.badge}>
                      {reg.submission_type === "project_registration"
                        ? "Inscrição em projeto"
                        : "Interesse em frente"}
                    </span>
                    <span className={`${styles.badge} ${styles.badgePink}`}>
                      Privado (membro e admins)
                    </span>
                  </div>

                  <div className={styles.detailBlock}>
                    <p>
                      <strong>E-mail de contato:</strong> {reg.contact_email}
                    </p>
                    {reg.contact_phone ? (
                      <p>
                        <strong>Telefone:</strong> {reg.contact_phone}
                      </p>
                    ) : null}
                    {reg.target_initiative_slug ? (
                      <p>
                        <strong>Projeto alvo:</strong>{" "}
                        {reg.target_initiative_slug}
                      </p>
                    ) : null}
                    {reg.target_pillar ? (
                      <p>
                        <strong>Frente / Pilar:</strong> {reg.target_pillar}
                      </p>
                    ) : null}
                    {reg.territory ? (
                      <p>
                        <strong>Território:</strong> {reg.territory}
                      </p>
                    ) : null}
                    <p>
                      <strong>Motivação:</strong> {reg.motivation}
                    </p>
                    {reg.availability ? (
                      <p>
                        <strong>Disponibilidade:</strong> {reg.availability}
                      </p>
                    ) : null}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`reg-notes-${reg.id}`}>
                      Observações internas (visível ao membro e admins)
                    </label>
                    <textarea
                      id={`reg-notes-${reg.id}`}
                      className={styles.textarea}
                      rows={2}
                      value={registrationNotes[reg.id] ?? reg.admin_notes ?? ""}
                      onChange={(e) =>
                        setRegistrationNotes((prev) => ({
                          ...prev,
                          [reg.id]: e.target.value,
                        }))
                      }
                      placeholder="Ex.: Boas-vindas e orientação de próximo encontro..."
                    />
                  </div>

                  {reg.status === "pending" ? (
                    <div className={styles.actionsRow}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnMint}`}
                        disabled={busyId === reg.id}
                        onClick={() =>
                          void handleReviewRegistration(reg, "approved")
                        }
                      >
                        {busyId === reg.id
                          ? "Salvando..."
                          : "Aprovar inscrição (manter privada)"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnDanger}`}
                        disabled={busyId === reg.id}
                        onClick={() =>
                          void handleReviewRegistration(reg, "rejected")
                        }
                      >
                        Recusar pedido
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
