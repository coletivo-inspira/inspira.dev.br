import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { MemberPortalClient } from "@/components/MemberPortal/MemberPortalClient";
import * as authModule from "@/lib/supabase/auth";
import * as clientModule from "@/lib/supabase/client";
import * as queriesModule from "@/lib/supabase/queries";
import type {
  InitiativeSubmissionRow,
  MemberRegistrationRow,
  ProfileRow,
} from "@/lib/supabase/types";

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: vi.fn(),
  getSupabaseClient: vi.fn(() => null),
}));

vi.mock("@/lib/supabase/auth", () => ({
  getCurrentUserSession: vi.fn(),
}));

vi.mock("@/lib/supabase/queries", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/supabase/queries")>(
      "@/lib/supabase/queries",
    );
  return {
    ...actual,
    listMyInitiativeSubmissions: vi.fn(),
    createInitiativeSubmission: vi.fn(),
    listMyRegistrations: vi.fn(),
    createMemberRegistration: vi.fn(),
  };
});

const mockUser = {
  id: "member-01",
  email: "joao@inspira.dev.br",
} as unknown as User;

const mockProfile: ProfileRow = {
  id: "member-01",
  email: "joao@inspira.dev.br",
  full_name: "João da Rede",
  avatar_url: null,
  role: "member",
  created_at: "2026-12-12T00:00:00Z",
  updated_at: "2026-12-12T00:00:00Z",
};

describe("MemberPortalClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientModule.isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(authModule.getCurrentUserSession).mockResolvedValue({
      user: mockUser,
      profile: mockProfile,
      role: "member",
      error: null,
    });
    vi.mocked(queriesModule.listMyInitiativeSubmissions).mockResolvedValue([]);
    vi.mocked(queriesModule.listMyRegistrations).mockResolvedValue([]);
  });

  it("exibe aviso de modo fallback e gate para /entrar/ quando não configurado", async () => {
    vi.mocked(clientModule.isSupabaseConfigured).mockReturnValue(false);

    render(<MemberPortalClient />);

    expect(
      await screen.findByText(
        /Modo de prévia estática \(Supabase não configurado\)/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Acesso exclusivo para membros autenticados/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /Entrar para acessar o Portal de Membros/i,
      }),
    ).toHaveAttribute("href", "/entrar/");
    expect(
      screen.queryByRole("tab", { name: /Cadastrar iniciativa/i }),
    ).not.toBeInTheDocument();
  });

  it("exibe gate de autenticação quando usuário não está logado", async () => {
    vi.mocked(authModule.getCurrentUserSession).mockResolvedValue({
      user: null,
      profile: null,
      role: null,
      error: null,
    });

    render(<MemberPortalClient />);

    expect(
      await screen.findByText(/Acesso exclusivo para membros autenticados/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Inscrições e interesses são privados/i),
    ).toBeInTheDocument();
  });

  it("permite membro cadastrar iniciativa que entra como Pendente", async () => {
    const createdSubmission: InitiativeSubmissionRow = {
      id: "sub-01",
      user_id: "member-01",
      proposed_slug: "cineclube-rio-formoso",
      title: "Cineclube Rio Formoso",
      eyebrow: "Cultura · Mostra comunitária",
      kind: "projeto",
      pillar: "Cultura",
      territory: "Bonito-MS",
      year_label: "2026",
      proposed_status: "Em desenvolvimento",
      external_href: null,
      stack: null,
      summary: "Sessões abertas mensais em praça pública em Bonito-MS.",
      sections: {},
      epistemic: "memoria-relatada",
      epistemic_note: null,
      status: "pending",
      admin_notes: null,
      approved_initiative_slug: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: "2026-12-12T10:00:00Z",
      updated_at: "2026-12-12T10:00:00Z",
    };

    vi.mocked(queriesModule.createInitiativeSubmission).mockResolvedValue({
      data: createdSubmission,
      error: null,
    });

    render(<MemberPortalClient />);

    const titleInput = await screen.findByLabelText(/Título da iniciativa/i);
    fireEvent.change(titleInput, {
      target: { value: "Cineclube Rio Formoso" },
    });
    fireEvent.change(screen.getByLabelText(/Subtítulo editorial/i), {
      target: { value: "Cultura · Mostra comunitária" },
    });
    fireEvent.change(screen.getByLabelText(/Resumo da iniciativa/i), {
      target: {
        value: "Sessões abertas mensais em praça pública em Bonito-MS.",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Enviar iniciativa para aprovação/i }),
    );

    await waitFor(() => {
      expect(queriesModule.createInitiativeSubmission).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedSlug: "cineclube-rio-formoso",
          title: "Cineclube Rio Formoso",
          eyebrow: "Cultura · Mostra comunitária",
          pillar: "Cultura",
          territory: "Bonito-MS",
        }),
      );
    });

    expect(
      await screen.findByText(/Iniciativa enviada para aprovação/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Cineclube Rio Formoso")).toBeInTheDocument();
    expect(screen.getAllByText("Pendente").length).toBeGreaterThanOrEqual(1);
  });

  it("exige consentimento de privacidade e envia inscrição em projeto social", async () => {
    const createdRegistration: MemberRegistrationRow = {
      id: "reg-01",
      user_id: "member-01",
      submission_type: "project_registration",
      target_initiative_slug: "coletivo-cuida",
      target_pillar: "Saude",
      full_name: "João da Rede",
      contact_email: "joao@inspira.dev.br",
      contact_phone: "67999990000",
      territory: "Bonito-MS",
      motivation: "Quero apoiar ações comunitárias de cuidado.",
      availability: "Sábados",
      privacy_consent: true,
      status: "pending",
      admin_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: "2026-12-12T10:30:00Z",
      updated_at: "2026-12-12T10:30:00Z",
    };

    vi.mocked(queriesModule.createMemberRegistration).mockResolvedValue({
      data: createdRegistration,
      error: null,
    });

    render(<MemberPortalClient />);

    const projectTab = await screen.findByRole("tab", {
      name: /Inscrever-se em projeto social/i,
    });
    fireEvent.click(projectTab);

    const selectProject = screen.getByLabelText(/Projeto ou iniciativa/i);
    fireEvent.change(selectProject, { target: { value: "coletivo-cuida" } });
    fireEvent.change(
      screen.getByLabelText(/Motivação e como deseja participar/i),
      {
        target: { value: "Quero apoiar ações comunitárias de cuidado." },
      },
    );

    // Tenta enviar sem consentimento
    fireEvent.click(
      screen.getByRole("button", {
        name: /Enviar inscrição em projeto social/i,
      }),
    );

    expect(
      await screen.findByText(/Consentimento de privacidade obrigatório/i),
    ).toBeInTheDocument();
    expect(queriesModule.createMemberRegistration).not.toHaveBeenCalled();

    // Marca consentimento e envia
    fireEvent.click(
      screen.getByLabelText(/Concordo com o uso privado destes dados/i),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Enviar inscrição em projeto social/i,
      }),
    );

    await waitFor(() => {
      expect(queriesModule.createMemberRegistration).toHaveBeenCalledWith(
        expect.objectContaining({
          submissionType: "project_registration",
          targetInitiativeSlug: "coletivo-cuida",
          privacyConsent: true,
        }),
      );
    });

    expect(
      await screen.findByText(/Inscrição registrada com privacidade/i),
    ).toBeInTheDocument();
  });

  it("permite manifestar interesse em frente e acompanha status Pendente, Aprovado e Recusado", async () => {
    const existingSubmissions: InitiativeSubmissionRow[] = [
      {
        id: "sub-approved",
        user_id: "member-01",
        proposed_slug: "oficina-codigo-aberto",
        title: "Oficina Código Aberto",
        eyebrow: "Tecnologia · Formação",
        kind: "projeto",
        pillar: "Tecnologia",
        territory: "Digital",
        year_label: "2026",
        proposed_status: "Ativo",
        external_href: null,
        stack: "TypeScript",
        summary: "Oficinas quinzenais de código aberto.",
        sections: {},
        epistemic: "fato-comprovado",
        epistemic_note: null,
        status: "approved",
        admin_notes: "Publicada no catálogo vivo.",
        approved_initiative_slug: "oficina-codigo-aberto",
        reviewed_by: "admin-01",
        reviewed_at: "2026-12-12T12:00:00Z",
        created_at: "2026-12-12T08:00:00Z",
        updated_at: "2026-12-12T12:00:00Z",
      },
    ];

    const existingRegistrations: MemberRegistrationRow[] = [
      {
        id: "reg-rejected",
        user_id: "member-01",
        submission_type: "front_interest",
        target_initiative_slug: null,
        target_pillar: "Cultura",
        full_name: "João da Rede",
        contact_email: "joao@inspira.dev.br",
        contact_phone: null,
        territory: "Bonito-MS",
        motivation: "Apoio em produção cultural.",
        availability: null,
        privacy_consent: true,
        status: "rejected",
        admin_notes: "Turma atual encerrada; aguarde próxima chamada.",
        reviewed_by: "admin-01",
        reviewed_at: "2026-12-12T11:00:00Z",
        created_at: "2026-12-12T09:00:00Z",
        updated_at: "2026-12-12T11:00:00Z",
      },
    ];

    const createdInterest: MemberRegistrationRow = {
      id: "reg-interest-new",
      user_id: "member-01",
      submission_type: "front_interest",
      target_initiative_slug: "hudi-pages",
      target_pillar: "Tecnologia",
      full_name: "João da Rede",
      contact_email: "joao@inspira.dev.br",
      contact_phone: null,
      territory: "Bonito-MS",
      motivation: "Quero contribuir com acessibilidade web.",
      availability: null,
      privacy_consent: true,
      status: "pending",
      admin_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: "2026-12-12T13:00:00Z",
      updated_at: "2026-12-12T13:00:00Z",
    };

    vi.mocked(queriesModule.listMyInitiativeSubmissions).mockResolvedValue(
      existingSubmissions,
    );
    vi.mocked(queriesModule.listMyRegistrations).mockResolvedValue(
      existingRegistrations,
    );
    vi.mocked(queriesModule.createMemberRegistration).mockResolvedValue({
      data: createdInterest,
      error: null,
    });

    render(<MemberPortalClient />);

    // Verifica pedidos existentes e aviso de privacidade
    expect(await screen.findByText("Oficina Código Aberto")).toBeInTheDocument();
    expect(screen.getByText("Aprovado")).toBeInTheDocument();
    expect(screen.getByText("Recusado")).toBeInTheDocument();
    expect(screen.getByText(/Publicada no catálogo vivo\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/Turma atual encerrada; aguarde próxima chamada\./i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ver iniciativa publicada/i }),
    ).toHaveAttribute("href", "/projetos/ver/?slug=oficina-codigo-aberto");
    expect(
      screen.getByText(
        /Privacidade de inscrições e manifestações de interesse/i,
      ),
    ).toBeInTheDocument();

    // Envia nova manifestação de interesse
    fireEvent.click(
      screen.getByRole("tab", { name: /Manifestar interesse em frente/i }),
    );
    fireEvent.change(screen.getByLabelText(/Frente \/ pilar de interesse/i), {
      target: { value: "Tecnologia" },
    });
    fireEvent.change(screen.getByLabelText(/Iniciativa específica/i), {
      target: { value: "hudi-pages" },
    });
    fireEvent.change(screen.getByLabelText(/Como gostaria de colaborar/i), {
      target: { value: "Quero contribuir com acessibilidade web." },
    });
    fireEvent.click(
      screen.getByLabelText(
        /Concordo com o tratamento privado desta manifestação/i,
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Enviar manifestação de interesse/i }),
    );

    await waitFor(() => {
      expect(queriesModule.createMemberRegistration).toHaveBeenCalledWith(
        expect.objectContaining({
          submissionType: "front_interest",
          targetPillar: "Tecnologia",
          targetInitiativeSlug: "hudi-pages",
          privacyConsent: true,
        }),
      );
    });

    expect(await screen.findByText("Pendente")).toBeInTheDocument();
  });
});
