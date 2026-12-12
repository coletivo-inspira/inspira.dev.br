"use client";

import { useState } from "react";
import { updateUserRoleAdmin } from "@/lib/supabase/queries";
import type { ProfileRow, UserRole } from "@/lib/supabase/types";
import styles from "./AdminPanel.module.css";

interface AdminUsersTabProps {
  profiles: ProfileRow[];
  currentUserId: string;
  onUpdated: () => Promise<void>;
}

export function AdminUsersTab({
  profiles,
  currentUserId,
  onUpdated,
}: AdminUsersTabProps) {
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});
  const [pendingSelfDemotionId, setPendingSelfDemotionId] = useState<
    string | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "warning";
    message: string;
  } | null>(null);

  const adminCount = profiles.filter((p) => p.role === "admin").length;

  async function applyRoleChange(profile: ProfileRow, nextRole: UserRole) {
    setBusyId(profile.id);
    setFeedback(null);
    setPendingSelfDemotionId(null);

    const res = await updateUserRoleAdmin(profile.id, nextRole);
    setBusyId(null);

    if (res.error || !res.data) {
      setFeedback({
        type: "error",
        message: res.error ?? "Não foi possível atualizar o papel do usuário.",
      });
      return;
    }

    await onUpdated();
    setFeedback({
      type: "success",
      message: `Papel de ${profile.full_name || profile.email || profile.id} atualizado para "${nextRole === "admin" ? "Administrador" : "Membro"}".`,
    });
  }

  function handleRoleSubmit(profile: ProfileRow) {
    const nextRole = draftRoles[profile.id] ?? profile.role;
    if (nextRole === profile.role) return;

    if (profile.role === "admin" && nextRole === "member" && adminCount <= 1) {
      setFeedback({
        type: "error",
        message:
          "Bloqueio preventivo: existe apenas 1 administrador ativo. Promova outro membro antes de remover este papel para evitar bloqueio de acesso ao painel.",
      });
      return;
    }

    if (
      profile.id === currentUserId &&
      profile.role === "admin" &&
      nextRole === "member" &&
      pendingSelfDemotionId !== profile.id
    ) {
      setPendingSelfDemotionId(profile.id);
      setFeedback({
        type: "warning",
        message:
          "Atenção: você está alterando o papel da sua própria conta para Membro e perderá o acesso a este painel após salvar. Clique em 'Confirmar próprio rebaixamento' se tiver certeza.",
      });
      return;
    }

    void applyRoleChange(profile, nextRole);
  }

  return (
    <section className={styles.card} aria-label="Gestão de usuários e papéis">
      <div className={styles.cardHeader}>
        <div>
          <p className="eyebrow">Controle de acesso · RLS Postgres</p>
          <h2>Usuários e papéis</h2>
        </div>
        <span className={styles.badge}>
          {profiles.length} perfis · {adminCount} admin(s)
        </span>
      </div>

      <p className={styles.muted}>
        Alterações de papel atualizam a coluna <code>public.profiles.role</code>
        , validada pelas políticas de RLS e pelo trigger{" "}
        <code>prevent_non_admin_role_change</code> no Postgres.
      </p>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`${styles.banner} ${
            feedback.type === "error"
              ? styles.bannerError
              : feedback.type === "warning"
                ? styles.bannerWarning
                : styles.bannerSuccess
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {profiles.length === 0 ? (
        <div className={styles.detailBlock}>
          Nenhum perfil cadastrado encontrado em <code>public.profiles</code>.
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Pessoa</th>
                <th>E-mail</th>
                <th>Papel atual</th>
                <th>Novo papel</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((profile) => {
                const selectedRole = draftRoles[profile.id] ?? profile.role;
                const isSelf = profile.id === currentUserId;
                const isChanged = selectedRole !== profile.role;
                const needsSelfConfirm =
                  pendingSelfDemotionId === profile.id &&
                  selectedRole === "member";

                return (
                  <tr key={profile.id}>
                    <td>
                      <strong>{profile.full_name || "Sem nome"}</strong>
                      {isSelf ? (
                        <div>
                          <span className={`${styles.badge} ${styles.badgeMint}`}>
                            Sua conta
                          </span>
                        </div>
                      ) : null}
                    </td>
                    <td>{profile.email || "—"}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          profile.role === "admin"
                            ? styles.badgeLime
                            : styles.badge
                        }`}
                      >
                        {profile.role === "admin" ? "Administrador" : "Membro"}
                      </span>
                    </td>
                    <td>
                      <label
                        htmlFor={`role-select-${profile.id}`}
                        className="sr-only"
                      >
                        Papel de {profile.full_name || profile.email || profile.id}
                      </label>
                      <select
                        id={`role-select-${profile.id}`}
                        className={styles.select}
                        value={selectedRole}
                        onChange={(e) => {
                          setPendingSelfDemotionId(null);
                          setDraftRoles((prev) => ({
                            ...prev,
                            [profile.id]: e.target.value as UserRole,
                          }));
                        }}
                      >
                        <option value="member">Membro</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </td>
                    <td>
                      {needsSelfConfirm ? (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnDanger} ${styles.btnSmall}`}
                          disabled={busyId === profile.id}
                          onClick={() =>
                            void applyRoleChange(profile, selectedRole)
                          }
                        >
                          Confirmar próprio rebaixamento
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSmall}`}
                          disabled={!isChanged || busyId === profile.id}
                          onClick={() => handleRoleSubmit(profile)}
                        >
                          {busyId === profile.id
                            ? "Atualizando..."
                            : "Atualizar papel"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
