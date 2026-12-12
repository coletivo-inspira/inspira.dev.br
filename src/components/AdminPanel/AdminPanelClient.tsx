"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import { withBasePath } from "@/lib/basePath";
import {
  getCurrentUserSession,
  signOutUser,
  type CurrentUserSessionResult,
} from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  getChapterLinksAdmin,
  listAllArchiveAdmin,
  listAllChaptersAdmin,
  listAllInitiativesAdmin,
  listAllRegistrationsAdmin,
  listAllSubmissionsAdmin,
  listProfilesAdmin,
} from "@/lib/supabase/queries";
import type {
  AdminChapterLinksSnapshot,
  ArchiveItemRow,
  HistoryChapterRow,
  InitiativeRow,
  InitiativeSubmissionRow,
  MemberRegistrationRow,
  ProfileRow,
} from "@/lib/supabase/types";
import { AdminApprovalsTab } from "./AdminApprovalsTab";
import { AdminArchiveTab } from "./AdminArchiveTab";
import { AdminChaptersTab } from "./AdminChaptersTab";
import { AdminInitiativesTab } from "./AdminInitiativesTab";
import { AdminLinksTab } from "./AdminLinksTab";
import styles from "./AdminPanel.module.css";
import { AdminUsersTab } from "./AdminUsersTab";

type AdminTabId =
  | "capitulos"
  | "iniciativas"
  | "arquivo"
  | "vinculos"
  | "aprovacoes"
  | "usuarios";

const ADMIN_TABS: ReadonlyArray<{ id: AdminTabId; label: string }> = [
  { id: "capitulos", label: "Capítulos" },
  { id: "iniciativas", label: "Iniciativas" },
  { id: "arquivo", label: "Arquivo Vivo & Storage" },
  { id: "vinculos", label: "Vínculos" },
  { id: "aprovacoes", label: "Aprovações" },
  { id: "usuarios", label: "Usuários & Papéis" },
];

const EMPTY_LINKS: AdminChapterLinksSnapshot = {
  chapterInitiatives: [],
  chapterArchiveItems: [],
  initiativeRelations: [],
  archiveInitiativeLinks: [],
};

export function AdminPanelClient() {
  const { source, refreshCatalog } = useLiveCatalog();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [sessionState, setSessionState] =
    useState<CurrentUserSessionResult | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>("capitulos");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [chapters, setChapters] = useState<HistoryChapterRow[]>([]);
  const [initiatives, setInitiatives] = useState<InitiativeRow[]>([]);
  const [archiveItems, setArchiveItems] = useState<ArchiveItemRow[]>([]);
  const [links, setLinks] = useState<AdminChapterLinksSnapshot>(EMPTY_LINKS);
  const [submissions, setSubmissions] = useState<InitiativeSubmissionRow[]>([]);
  const [registrations, setRegistrations] = useState<MemberRegistrationRow[]>(
    [],
  );
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);

  const isAdmin = Boolean(
    configured &&
      sessionState?.user &&
      sessionState?.profile?.role === "admin",
  );

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [
        chaptersRes,
        initiativesRes,
        archiveRes,
        linksRes,
        submissionsRes,
        registrationsRes,
        profilesRes,
      ] = await Promise.all([
        listAllChaptersAdmin(),
        listAllInitiativesAdmin(),
        listAllArchiveAdmin(),
        getChapterLinksAdmin(),
        listAllSubmissionsAdmin(),
        listAllRegistrationsAdmin(),
        listProfilesAdmin(),
      ]);

      setChapters(chaptersRes);
      setInitiatives(initiativesRes);
      setArchiveItems(archiveRes);
      setLinks(linksRes);
      setSubmissions(submissionsRes);
      setRegistrations(registrationsRes);
      setProfiles(profilesRes);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados administrativos do Supabase.",
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyAccess() {
      setCheckingAuth(true);
      const hasConfig = isSupabaseConfigured();
      if (!active) return;
      setConfigured(hasConfig);

      if (!hasConfig) {
        setSessionState({
          user: null,
          profile: null,
          role: null,
          error: null,
        });
        setCheckingAuth(false);
        return;
      }

      const current = await getCurrentUserSession();
      if (!active) return;
      setSessionState(current);
      setCheckingAuth(false);

      if (current.user && current.profile?.role === "admin") {
        await loadAdminData();
      }
    }

    void verifyAccess();

    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleCatalogMutation = useCallback(async () => {
    await refreshCatalog();
    await loadAdminData();
  }, [loadAdminData, refreshCatalog]);

  const handleNonCatalogMutation = useCallback(async () => {
    await loadAdminData();
  }, [loadAdminData]);

  async function handleSignOut() {
    await signOutUser();
    setSessionState({
      user: null,
      profile: null,
      role: null,
      error: null,
    });
    setChapters([]);
    setInitiatives([]);
    setArchiveItems([]);
    setLinks(EMPTY_LINKS);
    setSubmissions([]);
    setRegistrations([]);
    setProfiles([]);
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % ADMIN_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + ADMIN_TABS.length) % ADMIN_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = ADMIN_TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = ADMIN_TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  const pendingApprovalsCount = useMemo(() => {
    const pendingSubs = submissions.filter((s) => s.status === "pending").length;
    const pendingRegs = registrations.filter(
      (r) => r.status === "pending",
    ).length;
    return pendingSubs + pendingRegs;
  }, [registrations, submissions]);

  const tabCounts: Partial<Record<AdminTabId, number>> = {
    capitulos: chapters.length,
    iniciativas: initiatives.length,
    arquivo: archiveItems.length,
    aprovacoes: pendingApprovalsCount,
    usuarios: profiles.length,
  };

  return (
    <div className={styles.page}>
      <div className="section-container">
        <header className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.headerTitleGroup}>
              <p className="eyebrow">
                Painel Administrativo · Curadoria e Governança
              </p>
              <h1>Painel Administrativo do Coletivo Inspira</h1>
              <p className={styles.lead}>
                Gestão editorial dos capítulos da história, iniciativas, acervo
                do Arquivo Vivo no Supabase Storage, vínculos, aprovações de
                membros e papéis de acesso.
              </p>
            </div>

            {isAdmin && sessionState?.profile ? (
              <div className={styles.sessionBox}>
                <span className={`${styles.badge} ${styles.badgeLime}`}>
                  Admin ativo
                </span>
                <span className={styles.badge}>
                  {source === "supabase-live"
                    ? "Catálogo ao vivo"
                    : "Fallback estático"}
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.92rem" }}>
                  {sessionState.profile.full_name ||
                    sessionState.profile.email ||
                    sessionState.user?.email}
                </span>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
                  onClick={() => void handleSignOut()}
                >
                  Sair
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {checkingAuth ? (
          <section className={styles.gateCard} role="status" aria-live="polite">
            <h2>Verificando permissões de acesso...</h2>
            <p>
              Validando sessão autenticada e papel administrativo antes de
              liberar o painel.
            </p>
          </section>
        ) : !configured ? (
          <section
            className={styles.gateCard}
            aria-label="Acesso restrito — Supabase não configurado"
          >
            <span className={`${styles.badge} ${styles.badgeMustard}`}>
              Modo de prévia estática
            </span>
            <h2>Acesso restrito a administradores</h2>
            <p>
              O Supabase não está configurado neste ambiente de prévia local
              (<code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ausentes). Nenhum dado
              privado ou formulário administrativo é exposto sem autenticação
              real e papel <code>admin</code>.
            </p>
            <div className={styles.actionsRow}>
              <a
                className="button buttonPrimary"
                href={withBasePath("/entrar/")}
              >
                Ir para Entrar
              </a>
              <a
                className="button buttonSecondary"
                href={withBasePath("/membro/")}
              >
                Portal de Membros
              </a>
            </div>
          </section>
        ) : !sessionState?.user ? (
          <section
            className={styles.gateCard}
            aria-label="Acesso restrito — Autenticação necessária"
          >
            <span className={`${styles.badge} ${styles.badgeOrange}`}>
              Sessão não autenticada
            </span>
            <h2>Acesso restrito a administradores</h2>
            <p>
              Entre com sua conta autorizada para acessar as ferramentas de
              curadoria, edição de catálogo e moderação de pedidos.
            </p>
            <div className={styles.actionsRow}>
              <a
                className="button buttonPrimary"
                href={withBasePath("/entrar/")}
              >
                Entrar no portal
              </a>
              <a
                className="button buttonSecondary"
                href={withBasePath("/membro/")}
              >
                Acessar Portal de Membros
              </a>
            </div>
          </section>
        ) : !isAdmin ? (
          <section
            className={styles.gateCard}
            aria-label="Acesso restrito — Permissão insuficiente"
          >
            <span className={`${styles.badge} ${styles.badgePink}`}>
              Acesso negado · Papel: {sessionState.profile?.role ?? "member"}
            </span>
            <h2>Acesso restrito a administradores</h2>
            <p>
              Sua conta (
              <strong>
                {sessionState.profile?.email ||
                  sessionState.user.email ||
                  "membro"}
              </strong>
              ) está autenticada como <strong>membro</strong>. Apenas contas com
              papel <code>admin</code> podem editar o catálogo, publicar no
              Arquivo Vivo ou revisar pedidos privados.
            </p>
            <div className={styles.actionsRow}>
              <a
                className="button buttonPrimary"
                href={withBasePath("/membro/")}
              >
                Ir para o Portal de Membros
              </a>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnSecondary}`}
                onClick={() => void handleSignOut()}
              >
                Trocar de conta
              </button>
            </div>
          </section>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Seções do painel administrativo"
              className={styles.tabBar}
            >
              {ADMIN_TABS.map((tab, index) => {
                const selected = activeTab === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`admin-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`admin-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    className={styles.tabButton}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    <span>{tab.label}</span>
                    {count !== undefined ? (
                      <span className={styles.tabCount}>{count}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {dataError ? (
              <div
                role="alert"
                className={`${styles.banner} ${styles.bannerError}`}
                style={{ marginTop: "1.25rem" }}
              >
                <strong>Erro ao carregar dados administrativos:</strong>{" "}
                {dataError}
              </div>
            ) : null}

            {loadingData ? (
              <div
                role="status"
                aria-live="polite"
                className={styles.banner}
                style={{ marginTop: "1.25rem" }}
              >
                Carregando registros do Supabase...
              </div>
            ) : null}

            <div
              id={`admin-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`admin-tab-${activeTab}`}
              className={styles.tabPanel}
            >
              {activeTab === "capitulos" ? (
                <AdminChaptersTab
                  chapters={chapters}
                  onSaved={handleCatalogMutation}
                />
              ) : null}

              {activeTab === "iniciativas" ? (
                <AdminInitiativesTab
                  initiatives={initiatives}
                  onSaved={handleCatalogMutation}
                />
              ) : null}

              {activeTab === "arquivo" ? (
                <AdminArchiveTab
                  archiveItems={archiveItems}
                  initiatives={initiatives}
                  chapters={chapters}
                  onSaved={handleCatalogMutation}
                />
              ) : null}

              {activeTab === "vinculos" ? (
                <AdminLinksTab
                  chapters={chapters}
                  initiatives={initiatives}
                  archiveItems={archiveItems}
                  links={links}
                  onSaved={handleCatalogMutation}
                />
              ) : null}

              {activeTab === "aprovacoes" ? (
                <AdminApprovalsTab
                  submissions={submissions}
                  registrations={registrations}
                  onSubmissionApproved={handleCatalogMutation}
                  onUpdated={handleNonCatalogMutation}
                />
              ) : null}

              {activeTab === "usuarios" ? (
                <AdminUsersTab
                  profiles={profiles}
                  currentUserId={sessionState.user.id}
                  onUpdated={handleNonCatalogMutation}
                />
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
