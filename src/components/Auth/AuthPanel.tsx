"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { withBasePath } from "@/lib/basePath";
import {
  getCurrentUserSession,
  resolveAuthCallback,
  signInWithSocial,
  signInWithMagicLink,
  signOutUser,
} from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { ProfileRow, UserRole } from "@/lib/supabase/types";
import styles from "./AuthPanel.module.css";

interface AuthStatusMessage {
  tone: "info" | "warning" | "error" | "success";
  title: string;
  body: string;
}

function getRoleLabel(role: UserRole | null): string {
  return role === "admin" ? "Administrador" : "Membro";
}

export function AuthPanel() {
  const [configured, setConfigured] = useState<boolean>(() =>
    isSupabaseConfigured(),
  );
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isSubmittingMagicLink, setIsSubmittingMagicLink] =
    useState<boolean>(false);
  const [isStartingOAuth, setIsStartingOAuth] = useState<boolean>(false);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);

  const [email, setEmail] = useState<string>("");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [statusMessage, setStatusMessage] = useState<AuthStatusMessage | null>(
    null,
  );

  const loadSession = useCallback(async () => {
    const supabaseReady = isSupabaseConfigured();
    setConfigured(supabaseReady);
    setIsInitializing(true);

    try {
      const callbackResult = await resolveAuthCallback();
      const sessionResult = await getCurrentUserSession();

      setUser(sessionResult.user);
      setProfile(sessionResult.profile);
      setRole(sessionResult.role);

      if (callbackResult.error) {
        setStatusMessage({
          tone: "error",
          title: "Não foi possível concluir o retorno da autenticação",
          body: callbackResult.error,
        });
      } else if (sessionResult.error) {
        setStatusMessage({
          tone: "error",
          title: "Falha ao verificar a sessão",
          body: sessionResult.error,
        });
      } else if (callbackResult.hadCallbackParams && sessionResult.user) {
        setStatusMessage({
          tone: "success",
          title: "Acesso confirmado",
          body: "Sua sessão no Portal de Membros do Coletivo Inspira está ativa.",
        });
      }
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const handleMagicLinkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configured) {
      setStatusMessage({
        tone: "warning",
        title: "Modo de prévia estática ativo",
        body: "O envio de link mágico requer a configuração das variáveis do Supabase.",
      });
      return;
    }

    setIsSubmittingMagicLink(true);
    setStatusMessage(null);

    try {
      const result = await signInWithMagicLink(email);
      if (!result.ok) {
        setStatusMessage({
          tone: "error",
          title: "Não foi possível enviar o link mágico",
          body: result.error ?? "Verifique o e-mail informado e tente novamente.",
        });
        return;
      }

      setStatusMessage({
        tone: "success",
        title: "Link mágico enviado",
        body: `Enviamos um link de acesso para ${email.trim().toLowerCase()}. Abra sua caixa de entrada e clique no link para entrar.`,
      });
    } finally {
      setIsSubmittingMagicLink(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "github") => {
    if (!configured) {
      setStatusMessage({
        tone: "warning",
        title: "Modo de prévia estática ativo",
        body: `O login com ${provider === "google" ? "Google" : "GitHub"} requer a configuração das variáveis do Supabase.`,
      });
      return;
    }

    setIsStartingOAuth(true);
    setStatusMessage(null);

    try {
      const result = await signInWithSocial(provider);
      if (!result.ok) {
        setStatusMessage({
          tone: "error",
          title: `Não foi possível iniciar o login com ${provider === "google" ? "Google" : "GitHub"}`,
          body: result.error ?? "Tente novamente em alguns instantes.",
        });
      }
    } finally {
      setIsStartingOAuth(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setStatusMessage(null);

    try {
      const result = await signOutUser();
      if (!result.ok) {
        setStatusMessage({
          tone: "error",
          title: "Não foi possível encerrar a sessão",
          body: result.error ?? "Tente novamente.",
        });
        return;
      }

      setUser(null);
      setProfile(null);
      setRole(null);
      setStatusMessage({
        tone: "info",
        title: "Sessão encerrada",
        body: "Você saiu da sua conta. Quando quiser voltar, solicite um novo link mágico ou entre com Google.",
      });
    } finally {
      setIsSigningOut(false);
    }
  };

  const displayName =
    profile?.full_name ||
    (typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    (typeof user?.user_metadata?.name === "string"
      ? user.user_metadata.name
      : null);

  const displayEmail = profile?.email ?? user?.email ?? "Conta autenticada";

  return (
    <div className={styles.wrapper}>
      {!configured ? (
        <section
          className={styles.notice}
          data-tone="warning"
          role="status"
          aria-live="polite"
        >
          <p className={styles.noticeTitle}>
            Modo de prévia estática (sem credenciais Supabase)
          </p>
          <p className={styles.noticeText}>
            O site está operando em fallback estático local sem conexão com o
            Supabase. Para habilitar o login por link mágico, o acesso com
            Google e o envio de pedidos no Portal de Membros, configure{" "}
            <code className="font-mono-tabular">NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
            <code className="font-mono-tabular">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            no ambiente.
          </p>
        </section>
      ) : null}

      {statusMessage ? (
        <section
          className={styles.notice}
          data-tone={statusMessage.tone}
          role={statusMessage.tone === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <p className={styles.noticeTitle}>{statusMessage.title}</p>
          <p className={styles.noticeText}>{statusMessage.body}</p>
        </section>
      ) : null}

      <div className={styles.grid}>
        {user ? (
          <section
            className={styles.card}
            aria-labelledby="auth-session-heading"
          >
            <div className={styles.cardHeader}>
              <h2 id="auth-session-heading" className={styles.cardTitle}>
                Sessão autenticada
              </h2>
              <span
                className={`${styles.badge} font-mono-tabular`}
                data-role={role ?? "member"}
              >
                {getRoleLabel(role)}
              </span>
            </div>

            <p className={styles.cardDescription}>
              Sua conta está conectada ao Coletivo Inspira. Acesse o Portal de
              Membros para enviar iniciativas, inscrever-se em projetos sociais
              ou acompanhar seus pedidos.
            </p>

            <div className={styles.sessionMeta}>
              {displayName ? (
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Nome</span>
                  <span className={styles.metaValue}>{displayName}</span>
                </div>
              ) : null}
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>E-mail</span>
                <span className={styles.metaValue}>{displayEmail}</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Papel</span>
                <span className={`${styles.metaValue} font-mono-tabular`}>
                  {getRoleLabel(role)}
                </span>
              </div>
            </div>

            <div className={styles.actions}>
              <a
                className="button buttonPrimary"
                href={withBasePath("/membro/")}
              >
                Ir para o Portal de Membros
              </a>
              {role === "admin" ? (
                <a
                  className="button buttonSecondary"
                  href={withBasePath("/admin/")}
                >
                  Abrir Painel Admin
                </a>
              ) : null}
              <button
                type="button"
                className={styles.signOutButton}
                onClick={() => void handleSignOut()}
                disabled={isSigningOut}
              >
                {isSigningOut ? "Saindo..." : "Sair da conta"}
              </button>
            </div>
          </section>
        ) : (
          <section className={styles.card} aria-labelledby="auth-login-heading">
            <div className={styles.cardHeader}>
              <h2 id="auth-login-heading" className={styles.cardTitle}>
                Acessar sua conta
              </h2>
              <span
                className={`${styles.badge} font-mono-tabular`}
                data-tone={configured ? "live" : "preview"}
              >
                {configured ? "Supabase Auth" : "Prévia estática"}
              </span>
            </div>

            <p className={styles.cardDescription}>
              Entre sem senha usando um link mágico enviado ao seu e-mail ou
              conecte-se com sua conta Google ou GitHub.
            </p>

            <form
              className={styles.form}
              onSubmit={(event) => void handleMagicLinkSubmit(event)}
              noValidate
            >
              <div className={styles.field}>
                <label className={styles.label} htmlFor="auth-email">
                  E-mail para link mágico
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  className={styles.input}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={!configured || isSubmittingMagicLink || isInitializing}
                  required
                />
                <p className={styles.helper}>
                  Você receberá um link único com retorno seguro para{" "}
                  <code className="font-mono-tabular">/entrar/</code>.
                </p>
              </div>

              <div className={styles.actions}>
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={!configured || isSubmittingMagicLink || isInitializing}
                >
                  {isSubmittingMagicLink
                    ? "Enviando link mágico..."
                    : "Enviar link mágico"}
                </button>
              </div>
            </form>

            <div className={styles.field}>
              <span className={styles.label}>Ou entrar com provedor social</span>
              <button
                type="button"
                className={styles.oauthButton}
                onClick={() => void handleSocialLogin("google")}
                disabled={!configured || isStartingOAuth || isInitializing}
              >
                {isStartingOAuth
                  ? "Conectando ao Google..."
                  : "Entrar com Google"}
              </button>
              <button
                type="button"
                className={styles.oauthButton}
                onClick={() => void handleSocialLogin("github")}
                disabled={!configured || isStartingOAuth || isInitializing}
              >
                Entrar com GitHub
              </button>
            </div>
          </section>
        )}

        <aside
          className={`${styles.card} ${styles.cardMuted}`}
          aria-labelledby="auth-privacy-heading"
        >
          <h2 id="auth-privacy-heading" className={styles.cardTitle}>
            Como funciona o acesso
          </h2>
          <ul className={styles.ruleList}>
            <li>
              Contas novas recebem automaticamente o papel{" "}
              <strong>Membro</strong> para cadastrar iniciativas, inscrever-se
              em projetos sociais e manifestar interesse em frentes.
            </li>
            <li>
              Todo pedido enviado fica com status <strong>Pendente</strong> até
              a revisão editorial da equipe administradora.
            </li>
            <li>
              Apenas novas iniciativas aprovadas passam a aparecer no catálogo
              público. Dados pessoais de inscrições e interesses permanecem
              privados entre você e a administração.
            </li>
          </ul>
          <div className={styles.actions}>
            <a
              className="button buttonSecondary"
              href={withBasePath("/membro/")}
            >
              Conhecer o Portal de Membros
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
