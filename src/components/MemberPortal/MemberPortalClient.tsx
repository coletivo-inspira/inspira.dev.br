"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import { useLiveCatalog } from "@/components/CatalogProvider/CatalogProvider";
import type {
  EpistemicLevel,
  InitiativeKind,
  InitiativeRecord,
  InitiativeStatus,
  Territory,
} from "@/domain/types";
import { withBasePath } from "@/lib/basePath";
import { getInitiativeHref } from "@/lib/catalogLive";
import { getCurrentUserSession } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createInitiativeSubmission,
  createMemberRegistration,
  listMyInitiativeSubmissions,
  listMyRegistrations,
  slugifyText,
} from "@/lib/supabase/queries";
import type {
  ApprovalStatus,
  InitiativeSubmissionRow,
  MemberRegistrationRow,
  ProfileRow,
  UserRole,
} from "@/lib/supabase/types";
import type { ProjectPillar } from "@/types/project";
import styles from "./MemberPortal.module.css";

type MemberTabId = "initiative" | "project" | "interest";

interface PortalFeedback {
  tone: "info" | "warning" | "error" | "success";
  title: string;
  body: string;
}

const KIND_OPTIONS: ReadonlyArray<{ value: InitiativeKind; label: string }> = [
  { value: "projeto", label: "Projeto" },
  { value: "produto", label: "Produto" },
  { value: "evento", label: "Evento" },
  { value: "iniciativa-historica", label: "Iniciativa histórica" },
  { value: "servico-comercial", label: "Serviço comercial" },
];

const PILLAR_OPTIONS: ReadonlyArray<{ value: ProjectPillar; label: string }> = [
  { value: "Cultura", label: "Cultura" },
  { value: "Tecnologia", label: "Tecnologia" },
  { value: "Saude", label: "Saúde" },
  { value: "Diversidade", label: "Diversidade" },
];

const TERRITORY_OPTIONS: ReadonlyArray<Territory> = [
  "Bonito-MS",
  "Belo Horizonte-MG",
  "Bonito-MS e Belo Horizonte-MG",
  "Digital",
  "Rede Inspira",
];

const STATUS_OPTIONS: ReadonlyArray<InitiativeStatus> = [
  "Em desenvolvimento",
  "Ativo",
  "Sazonal",
  "Concluído",
  "Histórico",
  "A confirmar",
];

const EPISTEMIC_OPTIONS: ReadonlyArray<{
  value: EpistemicLevel;
  label: string;
}> = [
  { value: "memoria-relatada", label: "Memória relatada" },
  { value: "fato-comprovado", label: "Fato comprovado" },
  { value: "hipotese-historica", label: "Hipótese histórica" },
];

const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Recusado",
};

const PILLAR_LABELS: Record<ProjectPillar, string> = {
  Tecnologia: "Tecnologia",
  Cultura: "Cultura",
  Saude: "Saúde",
  Diversidade: "Diversidade",
};

function formatDatePtBr(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function isSocialOrActiveInitiative(item: InitiativeRecord): boolean {
  return (
    item.pillar === "Saude" ||
    item.pillar === "Diversidade" ||
    item.status === "Ativo" ||
    item.kind === "projeto"
  );
}

export function MemberPortalClient() {
  const { snapshot } = useLiveCatalog();

  const [configured, setConfigured] = useState<boolean>(() =>
    isSupabaseConfigured(),
  );
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  const [activeTab, setActiveTab] = useState<MemberTabId>("initiative");
  const [feedback, setFeedback] = useState<PortalFeedback | null>(null);

  const [submissions, setSubmissions] = useState<InitiativeSubmissionRow[]>([]);
  const [registrations, setRegistrations] = useState<MemberRegistrationRow[]>(
    [],
  );
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(false);

  // Formulário 1: Cadastrar iniciativa
  const [initTitle, setInitTitle] = useState<string>("");
  const [initSlug, setInitSlug] = useState<string>("");
  const [slugTouched, setSlugTouched] = useState<boolean>(false);
  const [initEyebrow, setInitEyebrow] = useState<string>("");
  const [initKind, setInitKind] = useState<InitiativeKind>("projeto");
  const [initPillar, setInitPillar] = useState<ProjectPillar>("Cultura");
  const [initTerritory, setInitTerritory] = useState<Territory>("Bonito-MS");
  const [initYearLabel, setInitYearLabel] = useState<string>("2026");
  const [initStatus, setInitStatus] =
    useState<InitiativeStatus>("Em desenvolvimento");
  const [initSummary, setInitSummary] = useState<string>("");
  const [initExternalHref, setInitExternalHref] = useState<string>("");
  const [initStack, setInitStack] = useState<string>("");
  const [initEpistemic, setInitEpistemic] =
    useState<EpistemicLevel>("memoria-relatada");
  const [initEpistemicNote, setInitEpistemicNote] = useState<string>("");
  const [isSubmittingInitiative, setIsSubmittingInitiative] =
    useState<boolean>(false);

  // Formulário 2: Inscrever-se em projeto social
  const socialAndActiveInitiatives = useMemo(() => {
    const prioritized = snapshot.initiatives.filter(isSocialOrActiveInitiative);
    const others = snapshot.initiatives.filter(
      (item) => !isSocialOrActiveInitiative(item),
    );
    return { prioritized, others, all: [...prioritized, ...others] };
  }, [snapshot.initiatives]);

  const [projSlug, setProjSlug] = useState<string>("");
  const [projFullName, setProjFullName] = useState<string>("");
  const [projEmail, setProjEmail] = useState<string>("");
  const [projPhone, setProjPhone] = useState<string>("");
  const [projTerritory, setProjTerritory] = useState<string>("Bonito-MS");
  const [projAvailability, setProjAvailability] = useState<string>("");
  const [projMotivation, setProjMotivation] = useState<string>("");
  const [projConsent, setProjConsent] = useState<boolean>(false);
  const [isSubmittingProject, setIsSubmittingProject] =
    useState<boolean>(false);

  // Formulário 3: Manifestar interesse em frente/iniciativa
  const [intPillar, setIntPillar] = useState<ProjectPillar>("Tecnologia");
  const [intSlug, setIntSlug] = useState<string>("");
  const [intFullName, setIntFullName] = useState<string>("");
  const [intEmail, setIntEmail] = useState<string>("");
  const [intPhone, setIntPhone] = useState<string>("");
  const [intTerritory, setIntTerritory] = useState<string>("Bonito-MS");
  const [intAvailability, setIntAvailability] = useState<string>("");
  const [intMotivation, setIntMotivation] = useState<string>("");
  const [intConsent, setIntConsent] = useState<boolean>(false);
  const [isSubmittingInterest, setIsSubmittingInterest] =
    useState<boolean>(false);

  useEffect(() => {
    if (!projSlug && socialAndActiveInitiatives.all.length > 0) {
      setProjSlug(socialAndActiveInitiatives.all[0].slug);
    }
  }, [projSlug, socialAndActiveInitiatives.all]);

  const loadMemberOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    try {
      const [mySubmissions, myRegistrations] = await Promise.all([
        listMyInitiativeSubmissions(),
        listMyRegistrations(),
      ]);
      setSubmissions(mySubmissions);
      setRegistrations(myRegistrations);
    } catch (err) {
      setFeedback({
        tone: "error",
        title: "Não foi possível carregar seus pedidos",
        body:
          err instanceof Error
            ? err.message
            : "Tente atualizar a página em alguns instantes.",
      });
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const ready = isSupabaseConfigured();
      if (cancelled) return;
      setConfigured(ready);

      if (!ready) {
        setIsLoadingSession(false);
        return;
      }

      setIsLoadingSession(true);
      try {
        const sessionResult = await getCurrentUserSession();
        if (cancelled) return;

        setUser(sessionResult.user);
        setProfile(sessionResult.profile);
        setRole(sessionResult.role);

        if (sessionResult.error) {
          setFeedback({
            tone: "error",
            title: "Não foi possível validar sua sessão",
            body: sessionResult.error,
          });
        }

        if (sessionResult.user) {
          const defaultName = sessionResult.profile?.full_name ?? "";
          const defaultEmail =
            sessionResult.profile?.email ?? sessionResult.user.email ?? "";

          setProjFullName((current) => current || defaultName);
          setProjEmail((current) => current || defaultEmail);
          setIntFullName((current) => current || defaultName);
          setIntEmail((current) => current || defaultEmail);

          await loadMemberOrders();
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [loadMemberOrders]);

  const initiativeTitleBySlug = useMemo(() => {
    return new Map(
      snapshot.initiatives.map((item) => [item.slug, item.title] as const),
    );
  }, [snapshot.initiatives]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    const order: MemberTabId[] = ["initiative", "project", "interest"];
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveTab(order[(currentIndex + 1) % order.length]);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveTab(order[(currentIndex - 1 + order.length) % order.length]);
    }
  };

  const handleInitiativeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    const normalizedSlug = slugifyText(initSlug || initTitle);
    if (
      !initTitle.trim() ||
      !normalizedSlug ||
      !initEyebrow.trim() ||
      !initSummary.trim()
    ) {
      setFeedback({
        tone: "error",
        title: "Campos obrigatórios pendentes",
        body: "Preencha título, identificador (slug), subtítulo editorial e resumo da iniciativa.",
      });
      return;
    }

    setIsSubmittingInitiative(true);
    try {
      const result = await createInitiativeSubmission({
        proposedSlug: normalizedSlug,
        title: initTitle,
        eyebrow: initEyebrow,
        kind: initKind,
        pillar: initPillar,
        territory: initTerritory,
        yearLabel: initYearLabel,
        proposedStatus: initStatus,
        externalHref: initExternalHref.trim() || undefined,
        stack: initStack.trim() || undefined,
        summary: initSummary,
        epistemic: initEpistemic,
        epistemicNote: initEpistemicNote.trim() || undefined,
      });

      if (result.error || !result.data) {
        setFeedback({
          tone: "error",
          title: "Não foi possível enviar a iniciativa",
          body: result.error ?? "Revise os dados e tente novamente.",
        });
        return;
      }

      setSubmissions((current) => [result.data!, ...current]);
      setInitTitle("");
      setInitSlug("");
      setSlugTouched(false);
      setInitEyebrow("");
      setInitSummary("");
      setInitExternalHref("");
      setInitStack("");
      setInitEpistemicNote("");

      setFeedback({
        tone: "success",
        title: "Iniciativa enviada para aprovação",
        body: "Seu cadastro entrou com status Pendente. Quando aprovado pela equipe administradora, ele passará a integrar o catálogo público.",
      });
    } finally {
      setIsSubmittingInitiative(false);
    }
  };

  const handleProjectRegistrationSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setFeedback(null);

    if (!projSlug) {
      setFeedback({
        tone: "error",
        title: "Selecione um projeto social",
        body: "Escolha o projeto ou iniciativa em que deseja se inscrever.",
      });
      return;
    }

    if (!projFullName.trim() || !projEmail.trim() || !projMotivation.trim()) {
      setFeedback({
        tone: "error",
        title: "Dados obrigatórios pendentes",
        body: "Informe seu nome completo, e-mail de contato e motivação para participar.",
      });
      return;
    }

    if (!projConsent) {
      setFeedback({
        tone: "error",
        title: "Consentimento de privacidade obrigatório",
        body: "Marque a confirmação de privacidade para enviar sua inscrição.",
      });
      return;
    }

    const selectedProject = snapshot.initiatives.find(
      (item) => item.slug === projSlug,
    );

    setIsSubmittingProject(true);
    try {
      const result = await createMemberRegistration({
        submissionType: "project_registration",
        targetInitiativeSlug: projSlug,
        targetPillar: selectedProject?.pillar ?? null,
        fullName: projFullName,
        contactEmail: projEmail,
        contactPhone: projPhone.trim() || undefined,
        territory: projTerritory.trim() || undefined,
        motivation: projMotivation,
        availability: projAvailability.trim() || undefined,
        privacyConsent: true,
      });

      if (result.error || !result.data) {
        setFeedback({
          tone: "error",
          title: "Não foi possível enviar a inscrição",
          body: result.error ?? "Revise os campos e tente novamente.",
        });
        return;
      }

      setRegistrations((current) => [result.data!, ...current]);
      setProjMotivation("");
      setProjAvailability("");
      setProjConsent(false);

      setFeedback({
        tone: "success",
        title: "Inscrição registrada com privacidade",
        body: "Sua inscrição entrou com status Pendente e permanece privada entre você e a equipe administradora.",
      });
    } finally {
      setIsSubmittingProject(false);
    }
  };

  const handleFrontInterestSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setFeedback(null);

    if (!intFullName.trim() || !intEmail.trim() || !intMotivation.trim()) {
      setFeedback({
        tone: "error",
        title: "Dados obrigatórios pendentes",
        body: "Informe seu nome completo, e-mail de contato e como gostaria de contribuir.",
      });
      return;
    }

    if (!intConsent) {
      setFeedback({
        tone: "error",
        title: "Consentimento de privacidade obrigatório",
        body: "Marque a confirmação de privacidade para enviar sua manifestação de interesse.",
      });
      return;
    }

    setIsSubmittingInterest(true);
    try {
      const result = await createMemberRegistration({
        submissionType: "front_interest",
        targetInitiativeSlug: intSlug || null,
        targetPillar: intPillar,
        fullName: intFullName,
        contactEmail: intEmail,
        contactPhone: intPhone.trim() || undefined,
        territory: intTerritory.trim() || undefined,
        motivation: intMotivation,
        availability: intAvailability.trim() || undefined,
        privacyConsent: true,
      });

      if (result.error || !result.data) {
        setFeedback({
          tone: "error",
          title: "Não foi possível enviar a manifestação de interesse",
          body: result.error ?? "Revise os campos e tente novamente.",
        });
        return;
      }

      setRegistrations((current) => [result.data!, ...current]);
      setIntMotivation("");
      setIntAvailability("");
      setIntConsent(false);

      setFeedback({
        tone: "success",
        title: "Interesse registrado com sucesso",
        body: "Sua manifestação de interesse está Pendente de revisão e permanece privada para você e administradores.",
      });
    } finally {
      setIsSubmittingInterest(false);
    }
  };

  const canAccessPortal = Boolean(
    configured && user && (role === "member" || role === "admin" || role === null),
  );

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
            Modo de prévia estática (Supabase não configurado)
          </p>
          <p className={styles.noticeText}>
            O Portal de Membros funciona conectado ao Supabase Auth e Postgres
            com Row-Level Security (RLS). Nesta prévia local sem credenciais
            configuradas, exibimos apenas as regras de funcionamento e acesso
            sem expor formulários ativos nem dados privados.
          </p>
        </section>
      ) : null}

      {feedback ? (
        <section
          className={styles.notice}
          data-tone={feedback.tone}
          role={feedback.tone === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <p className={styles.noticeTitle}>{feedback.title}</p>
          <p className={styles.noticeText}>{feedback.body}</p>
        </section>
      ) : null}

      {isLoadingSession ? (
        <section className={styles.card} aria-live="polite">
          <p className={styles.cardText}>
            Verificando sessão autenticada no Portal de Membros...
          </p>
        </section>
      ) : !canAccessPortal ? (
        <div className={styles.gateGrid}>
          <section className={styles.card} aria-labelledby="member-gate-heading">
            <h2 id="member-gate-heading" className={styles.cardTitle}>
              Acesso exclusivo para membros autenticados
            </h2>
            <p className={styles.cardText}>
              Para cadastrar novas iniciativas, inscrever-se em projetos sociais
              ou manifestar interesse em uma frente do Coletivo Inspira, faça
              login com link mágico no e-mail ou com sua conta Google.
            </p>
            <div className={styles.actions}>
              <a
                className="button buttonPrimary"
                href={withBasePath("/entrar/")}
              >
                Entrar para acessar o Portal de Membros
              </a>
              <a
                className="button buttonSecondary"
                href={withBasePath("/projetos/")}
              >
                Ver catálogo público de projetos
              </a>
            </div>
          </section>

          <aside
            className={`${styles.card} ${styles.cardTint}`}
            aria-labelledby="member-rules-heading"
          >
            <h2 id="member-rules-heading" className={styles.cardTitle}>
              Aprovação editorial e privacidade
            </h2>
            <ul className={styles.infoList}>
              <li>
                <strong>Todos os envios entram como Pendente:</strong> novas
                iniciativas passam por revisão administrativa antes de entrar no
                catálogo público.
              </li>
              <li>
                <strong>Inscrições e interesses são privados:</strong> telefone,
                e-mail de contato, disponibilidade e motivação nunca são
                exibidos em páginas públicas nem para outros membros.
              </li>
              <li>
                <strong>Acompanhamento transparente:</strong> na área{" "}
                <em>Meus pedidos</em>, você acompanha cada status (
                <span className="font-mono-tabular">Pendente</span>,{" "}
                <span className="font-mono-tabular">Aprovado</span> ou{" "}
                <span className="font-mono-tabular">Recusado</span>) e eventuais
                observações da curadoria.
              </li>
            </ul>
          </aside>
        </div>
      ) : (
        <>
          <section className={styles.sessionBar} aria-label="Identidade da sessão">
            <div className={styles.sessionInfo}>
              <span className={styles.sessionEyebrow}>Sessão de membro ativa</span>
              <div className={styles.sessionIdentity}>
                <span>
                  {profile?.full_name || profile?.email || user?.email}
                </span>
                <span
                  className={`${styles.roleBadge} font-mono-tabular`}
                  data-role={role ?? "member"}
                >
                  {role === "admin" ? "Administrador" : "Membro"}
                </span>
              </div>
            </div>

            <div className={styles.sessionActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => void loadMemberOrders()}
                disabled={isLoadingOrders}
              >
                {isLoadingOrders ? "Atualizando..." : "Atualizar pedidos"}
              </button>
              {role === "admin" ? (
                <a
                  className="button buttonSecondary"
                  href={withBasePath("/admin/")}
                >
                  Painel Admin
                </a>
              ) : null}
              <a
                className="button buttonSecondary"
                href={withBasePath("/entrar/")}
              >
                Minha conta
              </a>
            </div>
          </section>

          <section aria-label="Ações do portal de membros">
            <div
              className={styles.tablist}
              role="tablist"
              aria-label="Formulários do portal"
            >
              <button
                type="button"
                role="tab"
                id="tab-initiative"
                aria-selected={activeTab === "initiative"}
                aria-controls="panel-initiative"
                className={styles.tabButton}
                onClick={() => setActiveTab("initiative")}
                onKeyDown={(event) => handleTabKeyDown(event, 0)}
              >
                Cadastrar iniciativa
              </button>
              <button
                type="button"
                role="tab"
                id="tab-project"
                aria-selected={activeTab === "project"}
                aria-controls="panel-project"
                className={styles.tabButton}
                onClick={() => setActiveTab("project")}
                onKeyDown={(event) => handleTabKeyDown(event, 1)}
              >
                Inscrever-se em projeto social
              </button>
              <button
                type="button"
                role="tab"
                id="tab-interest"
                aria-selected={activeTab === "interest"}
                aria-controls="panel-interest"
                className={styles.tabButton}
                onClick={() => setActiveTab("interest")}
                onKeyDown={(event) => handleTabKeyDown(event, 2)}
              >
                Manifestar interesse em frente
              </button>
            </div>
          </section>

          {activeTab === "initiative" ? (
            <section
              id="panel-initiative"
              role="tabpanel"
              aria-labelledby="tab-initiative"
              className={styles.card}
            >
              <h2 className={styles.cardTitle}>Cadastrar nova iniciativa</h2>
              <p className={styles.cardText}>
                Proponha um novo projeto, evento, ferramenta ou memória para
                integrar a rede do Coletivo Inspira. O envio entra com status{" "}
                <strong className="font-mono-tabular">Pendente</strong> e só vai
                para o catálogo público após aprovação administrativa.
              </p>

              <form
                className={styles.form}
                onSubmit={(event) => void handleInitiativeSubmit(event)}
                noValidate
              >
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-title">
                      Título da iniciativa *
                    </label>
                    <input
                      id="init-title"
                      type="text"
                      className={styles.input}
                      placeholder="Ex.: Cineclube Rio Formoso"
                      value={initTitle}
                      onChange={(event) => {
                        const value = event.target.value;
                        setInitTitle(value);
                        if (!slugTouched) {
                          setInitSlug(slugifyText(value));
                        }
                      }}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-slug">
                      Identificador URL (slug) *
                    </label>
                    <input
                      id="init-slug"
                      type="text"
                      className={`${styles.input} font-mono-tabular`}
                      placeholder="cineclube-rio-formoso"
                      value={initSlug}
                      onChange={(event) => {
                        setSlugTouched(true);
                        setInitSlug(event.target.value);
                      }}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-eyebrow">
                      Subtítulo editorial (eyebrow) *
                    </label>
                    <input
                      id="init-eyebrow"
                      type="text"
                      className={styles.input}
                      placeholder="Ex.: Cultura · Mostra comunitária"
                      value={initEyebrow}
                      onChange={(event) => setInitEyebrow(event.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-kind">
                      Tipo de iniciativa
                    </label>
                    <select
                      id="init-kind"
                      className={styles.select}
                      value={initKind}
                      onChange={(event) =>
                        setInitKind(event.target.value as InitiativeKind)
                      }
                    >
                      {KIND_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-pillar">
                      Pilar principal
                    </label>
                    <select
                      id="init-pillar"
                      className={styles.select}
                      value={initPillar}
                      onChange={(event) =>
                        setInitPillar(event.target.value as ProjectPillar)
                      }
                    >
                      {PILLAR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-territory">
                      Território
                    </label>
                    <select
                      id="init-territory"
                      className={styles.select}
                      value={initTerritory}
                      onChange={(event) =>
                        setInitTerritory(event.target.value as Territory)
                      }
                    >
                      {TERRITORY_OPTIONS.map((territory) => (
                        <option key={territory} value={territory}>
                          {territory}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-year">
                      Ano ou período de referência
                    </label>
                    <input
                      id="init-year"
                      type="text"
                      className={styles.input}
                      placeholder="Ex.: 2026 ou Em apuração"
                      value={initYearLabel}
                      onChange={(event) => setInitYearLabel(event.target.value)}
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-status">
                      Situação proposta
                    </label>
                    <select
                      id="init-status"
                      className={styles.select}
                      value={initStatus}
                      onChange={(event) =>
                        setInitStatus(event.target.value as InitiativeStatus)
                      }
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="init-epistemic">
                      Nível epistêmico da informação
                    </label>
                    <select
                      id="init-epistemic"
                      className={styles.select}
                      value={initEpistemic}
                      onChange={(event) =>
                        setInitEpistemic(event.target.value as EpistemicLevel)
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
                    <label className={styles.label} htmlFor="init-external">
                      Link externo (opcional)
                    </label>
                    <input
                      id="init-external"
                      type="url"
                      className={styles.input}
                      placeholder="https://..."
                      value={initExternalHref}
                      onChange={(event) =>
                        setInitExternalHref(event.target.value)
                      }
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="init-stack">
                    Tecnologias ou formatos envolvidos (opcional)
                  </label>
                  <input
                    id="init-stack"
                    type="text"
                    className={styles.input}
                    placeholder="Ex.: Oficina presencial, Next.js, audiovisual"
                    value={initStack}
                    onChange={(event) => setInitStack(event.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="init-summary">
                    Resumo da iniciativa *
                  </label>
                  <textarea
                    id="init-summary"
                    className={styles.textarea}
                    placeholder="Descreva o propósito, o público e o que já existe ou se pretende construir."
                    value={initSummary}
                    onChange={(event) => setInitSummary(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="init-epistemic-note">
                    Nota documental ou de fonte (opcional)
                  </label>
                  <input
                    id="init-epistemic-note"
                    type="text"
                    className={styles.input}
                    placeholder="Ex.: Relato de participantes e registro fotográfico de acervo"
                    value={initEpistemicNote}
                    onChange={(event) =>
                      setInitEpistemicNote(event.target.value)
                    }
                  />
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={isSubmittingInitiative}
                  >
                    {isSubmittingInitiative
                      ? "Enviando iniciativa..."
                      : "Enviar iniciativa para aprovação"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          {activeTab === "project" ? (
            <section
              id="panel-project"
              role="tabpanel"
              aria-labelledby="tab-project"
              className={styles.card}
            >
              <h2 className={styles.cardTitle}>
                Inscrever-se em projeto social
              </h2>
              <p className={styles.cardText}>
                Escolha uma iniciativa da rede para participar. Seus dados
                pessoais ficam protegidos por políticas de privacidade e são
                visíveis apenas para você e para administradores.
              </p>

              <form
                className={styles.form}
                onSubmit={(event) => void handleProjectRegistrationSubmit(event)}
                noValidate
              >
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="proj-slug">
                    Projeto ou iniciativa *
                  </label>
                  <select
                    id="proj-slug"
                    className={styles.select}
                    value={projSlug}
                    onChange={(event) => setProjSlug(event.target.value)}
                    required
                  >
                    {socialAndActiveInitiatives.prioritized.length > 0 ? (
                      <optgroup label="Projetos sociais e frentes ativas">
                        {socialAndActiveInitiatives.prioritized.map((item) => (
                          <option key={item.slug} value={item.slug}>
                            {item.title} ({PILLAR_LABELS[item.pillar]} ·{" "}
                            {item.status})
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {socialAndActiveInitiatives.others.length > 0 ? (
                      <optgroup label="Outras iniciativas do catálogo">
                        {socialAndActiveInitiatives.others.map((item) => (
                          <option key={item.slug} value={item.slug}>
                            {item.title} ({PILLAR_LABELS[item.pillar]} ·{" "}
                            {item.status})
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </select>
                </div>

                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="proj-name">
                      Nome completo *
                    </label>
                    <input
                      id="proj-name"
                      type="text"
                      className={styles.input}
                      value={projFullName}
                      onChange={(event) => setProjFullName(event.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="proj-email">
                      E-mail de contato *
                    </label>
                    <input
                      id="proj-email"
                      type="email"
                      className={styles.input}
                      value={projEmail}
                      onChange={(event) => setProjEmail(event.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="proj-phone">
                      Telefone ou WhatsApp (opcional)
                    </label>
                    <input
                      id="proj-phone"
                      type="tel"
                      className={styles.input}
                      placeholder="(67) 99999-9999"
                      value={projPhone}
                      onChange={(event) => setProjPhone(event.target.value)}
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="proj-territory">
                      Cidade / território (opcional)
                    </label>
                    <input
                      id="proj-territory"
                      type="text"
                      className={styles.input}
                      value={projTerritory}
                      onChange={(event) => setProjTerritory(event.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="proj-availability">
                    Disponibilidade (opcional)
                  </label>
                  <input
                    id="proj-availability"
                    type="text"
                    className={styles.input}
                    placeholder="Ex.: Sábados pela manhã ou remoto à noite"
                    value={projAvailability}
                    onChange={(event) => setProjAvailability(event.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="proj-motivation">
                    Motivação e como deseja participar *
                  </label>
                  <textarea
                    id="proj-motivation"
                    className={styles.textarea}
                    placeholder="Conte por que quer se inscrever neste projeto e se possui alguma experiência ou interesse específico."
                    value={projMotivation}
                    onChange={(event) => setProjMotivation(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.checkboxRow}>
                  <input
                    id="proj-consent"
                    type="checkbox"
                    className={styles.checkbox}
                    checked={projConsent}
                    onChange={(event) => setProjConsent(event.target.checked)}
                    required
                  />
                  <label className={styles.checkboxLabel} htmlFor="proj-consent">
                    Concordo com o uso privado destes dados para avaliação da
                    minha inscrição pela administração do Coletivo Inspira (não
                    serão exibidos publicamente).
                  </label>
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={isSubmittingProject}
                  >
                    {isSubmittingProject
                      ? "Enviando inscrição..."
                      : "Enviar inscrição em projeto social"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          {activeTab === "interest" ? (
            <section
              id="panel-interest"
              role="tabpanel"
              aria-labelledby="tab-interest"
              className={styles.card}
            >
              <h2 className={styles.cardTitle}>
                Manifestar interesse em frente ou iniciativa
              </h2>
              <p className={styles.cardText}>
                Quer somar em Tecnologia, Cultura, Saúde ou Diversidade?
                Registre seu interesse de forma privada para que a coordenação
                entre em contato.
              </p>

              <form
                className={styles.form}
                onSubmit={(event) => void handleFrontInterestSubmit(event)}
                noValidate
              >
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-pillar">
                      Frente / pilar de interesse *
                    </label>
                    <select
                      id="int-pillar"
                      className={styles.select}
                      value={intPillar}
                      onChange={(event) =>
                        setIntPillar(event.target.value as ProjectPillar)
                      }
                      required
                    >
                      {PILLAR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-slug">
                      Iniciativa específica (opcional)
                    </label>
                    <select
                      id="int-slug"
                      className={styles.select}
                      value={intSlug}
                      onChange={(event) => setIntSlug(event.target.value)}
                    >
                      <option value="">
                        Interesse geral na frente selecionada
                      </option>
                      {snapshot.initiatives.map((item) => (
                        <option key={item.slug} value={item.slug}>
                          {item.title} ({PILLAR_LABELS[item.pillar]})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-name">
                      Nome completo *
                    </label>
                    <input
                      id="int-name"
                      type="text"
                      className={styles.input}
                      value={intFullName}
                      onChange={(event) => setIntFullName(event.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-email">
                      E-mail de contato *
                    </label>
                    <input
                      id="int-email"
                      type="email"
                      className={styles.input}
                      value={intEmail}
                      onChange={(event) => setIntEmail(event.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-phone">
                      Telefone ou WhatsApp (opcional)
                    </label>
                    <input
                      id="int-phone"
                      type="tel"
                      className={styles.input}
                      value={intPhone}
                      onChange={(event) => setIntPhone(event.target.value)}
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="int-territory">
                      Cidade / território (opcional)
                    </label>
                    <input
                      id="int-territory"
                      type="text"
                      className={styles.input}
                      value={intTerritory}
                      onChange={(event) => setIntTerritory(event.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="int-availability">
                    Disponibilidade (opcional)
                  </label>
                  <input
                    id="int-availability"
                    type="text"
                    className={styles.input}
                    placeholder="Ex.: Apoio pontual, eventos, desenvolvimento"
                    value={intAvailability}
                    onChange={(event) => setIntAvailability(event.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="int-motivation">
                    Como gostaria de colaborar *
                  </label>
                  <textarea
                    id="int-motivation"
                    className={styles.textarea}
                    placeholder="Conte suas ideias, habilidades ou o tipo de atuação que busca na frente."
                    value={intMotivation}
                    onChange={(event) => setIntMotivation(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.checkboxRow}>
                  <input
                    id="int-consent"
                    type="checkbox"
                    className={styles.checkbox}
                    checked={intConsent}
                    onChange={(event) => setIntConsent(event.target.checked)}
                    required
                  />
                  <label className={styles.checkboxLabel} htmlFor="int-consent">
                    Concordo com o tratamento privado desta manifestação de
                    interesse entre mim e a equipe administradora do Coletivo
                    Inspira.
                  </label>
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={isSubmittingInterest}
                  >
                    {isSubmittingInterest
                      ? "Enviando manifestação..."
                      : "Enviar manifestação de interesse"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          <section
            className={styles.ordersSection}
            aria-labelledby="my-orders-heading"
          >
            <div className={styles.ordersHeader}>
              <div>
                <p className="eyebrow">Acompanhamento individual</p>
                <h2 id="my-orders-heading" className={styles.cardTitle}>
                  Meus pedidos
                </h2>
              </div>
            </div>

            <aside className={styles.notice} aria-label="Aviso de privacidade">
              <p className={styles.noticeTitle}>
                Privacidade de inscrições e manifestações de interesse
              </p>
              <p className={styles.noticeText}>
                Seus dados pessoais de inscrição em projetos sociais e
                manifestações de interesse são privados e visíveis apenas para
                você e para administradores. Apenas iniciativas aprovadas passam
                a aparecer publicamente no catálogo do site.
              </p>
            </aside>

            <div className={styles.ordersColumns}>
              <div className={styles.orderGroup}>
                <h3 className={styles.orderGroupTitle}>
                  Iniciativas enviadas ({submissions.length})
                </h3>
                {submissions.length === 0 ? (
                  <p className={styles.emptyState}>
                    Você ainda não cadastrou nenhuma iniciativa para avaliação.
                  </p>
                ) : (
                  <ul className={styles.orderList}>
                    {submissions.map((item) => (
                      <li key={item.id} className={styles.orderCard}>
                        <div className={styles.orderCardHeader}>
                          <h4 className={styles.orderTitle}>{item.title}</h4>
                          <span
                            className={`${styles.statusBadge} font-mono-tabular`}
                            data-status={item.status}
                          >
                            {APPROVAL_STATUS_LABELS[item.status]}
                          </span>
                        </div>
                        <div className={styles.orderMeta}>
                          <span>{PILLAR_LABELS[item.pillar]}</span>
                          <span>{item.territory}</span>
                          <span className="font-mono-tabular">
                            Enviado em {formatDatePtBr(item.created_at)}
                          </span>
                        </div>
                        <p className={styles.orderBody}>{item.summary}</p>
                        {item.admin_notes ? (
                          <p className={styles.adminNoteBox}>
                            <strong>Observação da administração:</strong>{" "}
                            {item.admin_notes}
                          </p>
                        ) : null}
                        {item.status === "approved" &&
                        item.approved_initiative_slug ? (
                          <a
                            className={styles.inlineLink}
                            href={withBasePath(
                              getInitiativeHref(item.approved_initiative_slug),
                            )}
                          >
                            Ver iniciativa publicada
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={styles.orderGroup}>
                <h3 className={styles.orderGroupTitle}>
                  Inscrições e interesses ({registrations.length})
                </h3>
                {registrations.length === 0 ? (
                  <p className={styles.emptyState}>
                    Você ainda não enviou inscrições em projetos ou
                    manifestações de interesse.
                  </p>
                ) : (
                  <ul className={styles.orderList}>
                    {registrations.map((item) => {
                      const targetTitle = item.target_initiative_slug
                        ? (initiativeTitleBySlug.get(
                            item.target_initiative_slug,
                          ) ?? item.target_initiative_slug)
                        : null;
                      const typeLabel =
                        item.submission_type === "project_registration"
                          ? "Inscrição em projeto social"
                          : "Manifestação de interesse";

                      return (
                        <li key={item.id} className={styles.orderCard}>
                          <div className={styles.orderCardHeader}>
                            <h4 className={styles.orderTitle}>
                              {targetTitle
                                ? `${typeLabel}: ${targetTitle}`
                                : `${typeLabel} (${item.target_pillar ? PILLAR_LABELS[item.target_pillar] : "Rede Inspira"})`}
                            </h4>
                            <span
                              className={`${styles.statusBadge} font-mono-tabular`}
                              data-status={item.status}
                            >
                              {APPROVAL_STATUS_LABELS[item.status]}
                            </span>
                          </div>
                          <div className={styles.orderMeta}>
                            {item.target_pillar ? (
                              <span>{PILLAR_LABELS[item.target_pillar]}</span>
                            ) : null}
                            {item.territory ? (
                              <span>{item.territory}</span>
                            ) : null}
                            <span className="font-mono-tabular">
                              Enviado em {formatDatePtBr(item.created_at)}
                            </span>
                          </div>
                          <p className={styles.orderBody}>{item.motivation}</p>
                          {item.admin_notes ? (
                            <p className={styles.adminNoteBox}>
                              <strong>Observação da administração:</strong>{" "}
                              {item.admin_notes}
                            </p>
                          ) : null}
                          {item.target_initiative_slug ? (
                            <a
                              className={styles.inlineLink}
                              href={withBasePath(
                                getInitiativeHref(item.target_initiative_slug),
                              )}
                            >
                              Ver página da iniciativa
                            </a>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
