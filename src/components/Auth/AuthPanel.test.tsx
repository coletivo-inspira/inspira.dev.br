import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { AuthPanel } from "@/components/Auth/AuthPanel";
import * as authModule from "@/lib/supabase/auth";
import * as clientModule from "@/lib/supabase/client";

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: vi.fn(),
  getSupabaseClient: vi.fn(() => null),
}));

vi.mock("@/lib/supabase/auth", () => ({
  resolveAuthCallback: vi.fn(),
  getCurrentUserSession: vi.fn(),
  signInWithMagicLink: vi.fn(),
  signInWithSocial: vi.fn(),
  signOutUser: vi.fn(),
}));

const mockUser = {
  id: "user-123",
  email: "membro@inspira.dev.br",
  user_metadata: {
    full_name: "Ana Inspira",
  },
} as unknown as User;

describe("AuthPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientModule.isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(authModule.resolveAuthCallback).mockResolvedValue({
      session: null,
      error: null,
      hadCallbackParams: false,
    });
    vi.mocked(authModule.getCurrentUserSession).mockResolvedValue({
      user: null,
      profile: null,
      role: null,
      error: null,
    });
    vi.mocked(authModule.signInWithMagicLink).mockResolvedValue({
      ok: true,
      error: null,
    });
    vi.mocked(authModule.signInWithSocial).mockResolvedValue({
      ok: true,
      error: null,
    });
    vi.mocked(authModule.signOutUser).mockResolvedValue({
      ok: true,
      error: null,
    });
  });

  it("exibe aviso de modo fallback quando o Supabase não está configurado", async () => {
    vi.mocked(clientModule.isSupabaseConfigured).mockReturnValue(false);

    render(<AuthPanel />);

    await waitFor(() => {
      expect(authModule.resolveAuthCallback).toHaveBeenCalledTimes(1);
    });

    expect(
      screen.getByText(/Modo de prévia estática \(sem credenciais Supabase\)/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/E-mail para link mágico/i)).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Enviar link mágico/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Entrar com Google/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Entrar com GitHub/i }),
    ).toBeDisabled();
  });

  it("exibe erro quando o callback OAuth/PKCE retorna falha", async () => {
    vi.mocked(authModule.resolveAuthCallback).mockResolvedValue({
      session: null,
      error: "Acesso cancelado pelo provedor de autenticação.",
      hadCallbackParams: true,
    });

    render(<AuthPanel />);

    await waitFor(() => {
      expect(
        screen.getByText(/Acesso cancelado pelo provedor de autenticação\./i),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("envia link mágico por e-mail e exibe confirmação em português", async () => {
    render(<AuthPanel />);

    const emailInput = await screen.findByLabelText(/E-mail para link mágico/i);
    await waitFor(() => {
      expect(emailInput).not.toBeDisabled();
    });

    fireEvent.change(emailInput, { target: { value: "pessoa@inspira.dev.br" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar link mágico/i }));

    await waitFor(() => {
      expect(authModule.signInWithMagicLink).toHaveBeenCalledWith(
        "pessoa@inspira.dev.br",
      );
    });

    expect(
      await screen.findByText(/Enviamos um link de acesso para pessoa@inspira\.dev\.br/i),
    ).toBeInTheDocument();
  });

  it("inicia login com Google e exibe erro caso falhe", async () => {
    vi.mocked(authModule.signInWithSocial).mockResolvedValueOnce({
      ok: false,
      error: "Falha simulada no Google OAuth.",
    });

    render(<AuthPanel />);

    const googleButton = await screen.findByRole("button", {
      name: /Entrar com Google/i,
    });
    await waitFor(() => {
      expect(googleButton).not.toBeDisabled();
    });

    fireEvent.click(googleButton);

    await waitFor(() => {
      expect(authModule.signInWithSocial).toHaveBeenCalledWith("google");
    });

    expect(
      await screen.findByText(/Falha simulada no Google OAuth\./i),
    ).toBeInTheDocument();
  });

  it("inicia login com GitHub e exibe erro caso falhe", async () => {
    vi.mocked(authModule.signInWithSocial).mockResolvedValueOnce({
      ok: false,
      error: "Falha simulada no GitHub OAuth.",
    });

    render(<AuthPanel />);

    const githubButton = await screen.findByRole("button", {
      name: /Entrar com GitHub/i,
    });
    await waitFor(() => {
      expect(githubButton).not.toBeDisabled();
    });

    fireEvent.click(githubButton);

    await waitFor(() => {
      expect(authModule.signInWithSocial).toHaveBeenCalledWith("github");
    });

    expect(
      await screen.findByText(/Falha simulada no GitHub OAuth\./i),
    ).toBeInTheDocument();
  });

  it("exibe sessão autenticada de Membro sem link Admin e permite sair", async () => {
    vi.mocked(authModule.getCurrentUserSession).mockResolvedValue({
      user: mockUser,
      profile: {
        id: "user-123",
        email: "membro@inspira.dev.br",
        full_name: "Ana Inspira",
        avatar_url: null,
        role: "member",
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      },
      role: "member",
      error: null,
    });

    render(<AuthPanel />);

    expect(await screen.findByText("Ana Inspira")).toBeInTheDocument();
    expect(screen.getByText("membro@inspira.dev.br")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ir para o Portal de Membros/i }),
    ).toHaveAttribute("href", "/membro/");
    expect(
      screen.queryByRole("link", { name: /Abrir Painel Admin/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Sair da conta/i }));

    await waitFor(() => {
      expect(authModule.signOutUser).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText(/Sessão encerrada/i)).toBeInTheDocument();
  });

  it("exibe atalho para Painel Admin quando o papel é admin", async () => {
    vi.mocked(authModule.getCurrentUserSession).mockResolvedValue({
      user: mockUser,
      profile: {
        id: "user-123",
        email: "admin@inspira.dev.br",
        full_name: "Coordenação Inspira",
        avatar_url: null,
        role: "admin",
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      },
      role: "admin",
      error: null,
    });

    render(<AuthPanel />);

    expect(
      await screen.findByRole("link", { name: /Abrir Painel Admin/i }),
    ).toHaveAttribute("href", "/admin/");
  });
});
