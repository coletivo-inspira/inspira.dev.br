import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCurrentUserSession,
  resolveAuthCallback,
  signInWithGoogle,
  signInWithMagicLink,
} from "@/lib/supabase/auth";
import {
  __resetSupabaseClientForTest,
  __setSupabaseClientForTest,
  getSupabaseClient,
  isSupabaseConfigured,
  type InspiraSupabaseClient,
} from "@/lib/supabase/client";
import {
  deleteInitiativeAdmin,
  fetchLiveCatalogSnapshot,
  uploadArchiveAssetAdmin,
} from "@/lib/supabase/queries";

function walkSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("supabase client configuration and key hygiene", () => {
  afterEach(() => {
    __resetSupabaseClientForTest();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    vi.restoreAllMocks();
  });

  it("never references forbidden server secret key anywhere in src/", () => {
    const srcRoot = path.resolve(__dirname, "../..");
    const files = walkSourceFiles(srcRoot);
    const forbiddenKey = ["service", "role"].join("_");
    for (const filePath of files) {
      const content = fs.readFileSync(filePath, "utf8");
      expect(content.toLowerCase(), `Unexpected server key in ${filePath}`).not.toContain(
        forbiddenKey,
      );
    }
  });

  it("returns unconfigured/null safely when env vars are missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient()).toBeNull();
    await expect(fetchLiveCatalogSnapshot()).resolves.toBeNull();
  });

  it("initializes PKCE client singleton when public env vars are present", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://exemplo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-public-key-exemplo";

    expect(isSupabaseConfigured()).toBe(true);
    const clientA = getSupabaseClient();
    const clientB = getSupabaseClient();
    expect(clientA).not.toBeNull();
    expect(clientA).toBe(clientB);
  });
});

describe("supabase auth & queries (mocked offline)", () => {
  afterEach(() => {
    __resetSupabaseClientForTest();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("sends magic link and Google OAuth with /entrar/ redirect and resolves callback without calling exchangeCodeForSession", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    const signInWithOAuth = vi.fn().mockResolvedValue({ error: null });
    const getSession = vi.fn().mockResolvedValue({
      data: {
        session: {
          user: { id: "user-1", email: "membro@inspira.dev.br", user_metadata: {} },
        },
      },
      error: null,
    });
    const exchangeCodeForSession = vi.fn();

    const mockClient = {
      auth: {
        signInWithOtp,
        signInWithOAuth,
        getSession,
        exchangeCodeForSession,
      },
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(mockClient);

    const otpRes = await signInWithMagicLink("Pessoa@Inspira.dev.br");
    expect(otpRes).toEqual({ ok: true, error: null });
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "pessoa@inspira.dev.br",
      options: {
        emailRedirectTo: `${window.location.origin}/entrar/`,
      },
    });

    const oauthRes = await signInWithGoogle();
    expect(oauthRes).toEqual({ ok: true, error: null });
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/entrar/`,
      },
    });

    window.history.replaceState(
      null,
      "",
      "/entrar/?code=pkce-123&error_description=Link+expirado",
    );
    const callback = await resolveAuthCallback();
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(callback.error).toBe("Link expirado");
    expect(callback.hadCallbackParams).toBe(true);
    expect(window.location.search).toBe("");
  });

  it("creates missing member profile automatically on getCurrentUserSession", async () => {
    const single = vi.fn().mockResolvedValue({
      data: {
        id: "user-2",
        email: "nova@inspira.dev.br",
        full_name: "Pessoa Nova",
        avatar_url: null,
        role: "member",
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      },
      error: null,
    });

    const mockClient = {
      auth: {
        getSession: vi.fn().mockResolvedValue({
          data: {
            session: {
              user: {
                id: "user-2",
                email: "nova@inspira.dev.br",
                user_metadata: { full_name: "Pessoa Nova" },
              },
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single,
          }),
        }),
      }),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(mockClient);

    const result = await getCurrentUserSession();
    expect(result.role).toBe("member");
    expect(result.profile?.email).toBe("nova@inspira.dev.br");
  });

  it("returns null from fetchLiveCatalogSnapshot when unseeded or on query error", async () => {
    const emptyTableResult = { data: [], error: null };
    const orderChain = {
      order: vi.fn().mockResolvedValue(emptyTableResult),
      eq: vi.fn(),
    };
    orderChain.eq.mockReturnValue(orderChain);

    // Build self-returning chainable mock
    const makeChain = (res: unknown) => {
      const chain: Record<string, unknown> = {};
      chain.select = vi.fn(() => chain);
      chain.eq = vi.fn(() => chain);
      chain.order = vi.fn(() => Promise.resolve(res));
      // For tables with two .order() calls
      let orderCalls = 0;
      chain.order = vi.fn(() => {
        orderCalls += 1;
        if (orderCalls === 1) {
          return {
            order: vi.fn().mockResolvedValue(res),
            then: (onFulfilled: (v: unknown) => unknown) =>
              Promise.resolve(res).then(onFulfilled),
          };
        }
        return Promise.resolve(res);
      });
      return chain;
    };

    const unseededClient = {
      from: vi.fn(() => makeChain({ data: [], error: null })),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(unseededClient);
    await expect(fetchLiveCatalogSnapshot()).resolves.toBeNull();

    const errorClient = {
      from: vi.fn(() => makeChain({ data: null, error: { message: "offline" } })),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(errorClient);
    await expect(fetchLiveCatalogSnapshot()).resolves.toBeNull();
  });

  it("handles FK 23503 on deleteInitiativeAdmin with clear Portuguese guidance", async () => {
    const mockClient = {
      from: vi.fn().mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            error: {
              code: "23503",
              message:
                'update or delete on table "initiatives" violates foreign key constraint "archive_items_project_slug_fkey"',
            },
          }),
        }),
      }),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(mockClient);
    const res = await deleteInitiativeAdmin("festa-inspira");
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Arquivo Vivo/i);
    expect(res.error).toMatch(/Desvincule/i);
  });

  it("blocks draft upload to public bucket and rolls back Storage upload if DB upsert fails", async () => {
    const validPngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
      0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
      0xae, 0x42, 0x60, 0x82,
    ]);
    const file = new File([validPngBytes], "registro.png", { type: "image/png" });

    const upload = vi.fn().mockResolvedValue({ error: null });
    const remove = vi.fn().mockResolvedValue({ error: null });
    const getPublicUrl = vi.fn().mockReturnValue({
      data: {
        publicUrl:
          "https://exemplo.supabase.co/storage/v1/object/public/arquivo-vivo/acervo/festa-inspira/arq-1.png",
      },
    });

    const mockClient = {
      storage: {
        from: vi.fn().mockReturnValue({
          upload,
          remove,
          getPublicUrl,
        }),
      },
      from: vi.fn().mockReturnValue({
        upsert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: "Violação de guardrail no banco" },
            }),
          }),
        }),
      }),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(mockClient);

    // 1. Draft refused before upload
    const draftRes = await uploadArchiveAssetAdmin({
      file,
      id: "arq-novo",
      title: "Registro de memória",
      projectSlug: "festa-inspira",
      eventGroupId: "festa-inspira-acervo",
      eventGroupLabel: "Festa Inspira",
      year: 2016,
      yearDisplay: "2016",
      territory: "Bonito-MS",
      category: "Documento e memória",
      caption: "Registro autorizado.",
      epistemic: "fato-comprovado",
      historicalRecord: true,
      aspectHint: "square",
      usageAuthorized: true,
      authorizationNote: "Autorização registrada em ata",
      provenance: "Acervo físico do coletivo",
      confirmationDegree: "confirmado",
      sensitiveContentChecked: true,
      isPublished: false,
    });
    expect(draftRes.data).toBeNull();
    expect(draftRes.error).toMatch(/bucket público/i);
    expect(upload).not.toHaveBeenCalled();

    // 2. DB failure rolls back uploaded Storage object
    const rollbackRes = await uploadArchiveAssetAdmin({
      file,
      id: "arq-novo",
      title: "Registro de memória",
      projectSlug: "festa-inspira",
      eventGroupId: "festa-inspira-acervo",
      eventGroupLabel: "Festa Inspira",
      year: 2016,
      yearDisplay: "2016",
      territory: "Bonito-MS",
      category: "Documento e memória",
      caption: "Registro autorizado.",
      epistemic: "fato-comprovado",
      historicalRecord: true,
      aspectHint: "square",
      usageAuthorized: true,
      authorizationNote: "Autorização registrada em ata",
      provenance: "Acervo físico do coletivo",
      confirmationDegree: "confirmado",
      sensitiveContentChecked: true,
      isPublished: true,
    });
    expect(rollbackRes.data).toBeNull();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
