import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CatalogProvider,
  useLiveCatalog,
} from "@/components/CatalogProvider/CatalogProvider";
import {
  deriveCulturalEvents,
  deriveImpactMetrics,
  deriveProjectsShowcase,
  getInitiativeHref,
  getStaticCatalogSnapshot,
  isStaticInitiativeSlug,
} from "@/lib/catalogLive";
import {
  __resetSupabaseClientForTest,
  __setSupabaseClientForTest,
  type InspiraSupabaseClient,
} from "@/lib/supabase/client";
import { notifyCatalogUpdated } from "@/lib/supabase/queries";

function CatalogProbe() {
  const { snapshot, source, isLoading, refreshCatalog } = useLiveCatalog();
  return (
    <div>
      <span data-testid="source">{source}</span>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="count">{snapshot.initiatives.length}</span>
      <button type="button" onClick={() => void refreshCatalog()}>
        Atualizar
      </button>
    </div>
  );
}

function makeSupabaseCatalogMock(
  rowsByTable: Record<string, unknown[]>,
): InspiraSupabaseClient {
  return {
    from: vi.fn((table: string) => {
      const data = rowsByTable[table] ?? [];
      const result = { data, error: null };
      const chain: Record<string, unknown> = {};
      chain.select = vi.fn(() => chain);
      chain.eq = vi.fn(() => chain);
      chain.order = vi.fn(() => chain);
      chain.then = (
        onFulfilled: (value: unknown) => unknown,
        onRejected?: (reason: unknown) => unknown,
      ) => Promise.resolve(result).then(onFulfilled, onRejected);
      return chain;
    }),
  } as unknown as InspiraSupabaseClient;
}

describe("catalogLive helpers & CatalogProvider fallback", () => {
  afterEach(() => {
    __resetSupabaseClientForTest();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    vi.restoreAllMocks();
  });

  it("distinguishes static slugs from newly approved dynamic slugs in getInitiativeHref", () => {
    expect(isStaticInitiativeSlug("festa-inspira")).toBe(true);
    expect(getInitiativeHref("festa-inspira")).toBe("/projetos/festa-inspira/");

    expect(isStaticInitiativeSlug("nova-frente-2026")).toBe(false);
    expect(getInitiativeHref("nova-frente-2026")).toBe(
      "/projetos/ver/?slug=nova-frente-2026",
    );
  });

  it("provides a safe static fallback when useLiveCatalog is called outside CatalogProvider", () => {
    render(<CatalogProbe />);
    expect(screen.getByTestId("source").textContent).toBe("static-fallback");
    expect(screen.getByTestId("count").textContent).toBe("23");
  });

  it("derives showcase, cultural events, and impact metrics from active snapshot", () => {
    const staticSnapshot = getStaticCatalogSnapshot();
    expect(deriveProjectsShowcase(staticSnapshot)).toHaveLength(6);
    expect(deriveCulturalEvents(staticSnapshot)).toHaveLength(3);
    expect(
      deriveImpactMetrics(staticSnapshot).find(
        (m) => m.label === "Iniciativas no hub",
      )?.value,
    ).toBe("23");
  });

  it("keeps static-fallback when Supabase is unconfigured or unseeded", async () => {
    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(screen.getByTestId("source").textContent).toBe("static-fallback");
    expect(screen.getByTestId("count").textContent).toBe("23");

    // Unseeded DB mock (empty chapters/initiatives) also stays static-fallback
    __setSupabaseClientForTest(
      makeSupabaseCatalogMock({
        history_chapters: [],
        initiatives: [],
        archive_items: [],
      }),
    );

    await act(async () => {
      screen.getByRole("button", { name: "Atualizar" }).click();
    });

    expect(screen.getByTestId("source").textContent).toBe("static-fallback");
    expect(screen.getByTestId("count").textContent).toBe("23");
  });

  it("switches to supabase-live when populated and updates immediately on inspira:catalog-updated", async () => {
    const baseChapter = {
      number: 1,
      code: "01",
      anchor_id: "capitulo-01",
      title: "De onde viemos",
      period_label: "Raízes",
      timeline_mark: "Raízes",
      summary: "Resumo",
      narrative: ["Parágrafo 1"],
      epistemic: "memoria-relatada",
      epistemic_note: null,
      published: true,
      sort_order: 1,
      created_at: "2026-12-12T00:00:00Z",
      updated_at: "2026-12-12T00:00:00Z",
    };

    const baseInitiative = {
      slug: "festa-inspira",
      title: "Festa Inspira",
      eyebrow: "Origem",
      kind: "evento",
      pillar: "Cultura",
      showcase: "Festas",
      territory: "Bonito-MS",
      year_label: "2016",
      status: "Histórico",
      epistemic: "fato-comprovado",
      epistemic_note: null,
      featured_on_home: false,
      home_order: null,
      external_href: null,
      stack: null,
      summary: "Resumo da Festa",
      cover_media_id: "arq-1",
      sections: { oQueE: "Evento inicial" },
      approval_status: "approved",
      is_public: true,
      submitted_by: null,
      reviewed_by: null,
      reviewed_at: null,
      display_order: 1,
      created_at: "2026-12-12T00:00:00Z",
      updated_at: "2026-12-12T00:00:00Z",
    };

    const rowsByTable: Record<string, unknown[]> = {
      history_chapters: [baseChapter],
      initiatives: [baseInitiative],
      archive_items: [],
      chapter_initiatives: [
        { chapter_number: 1, initiative_slug: "festa-inspira", sort_order: 1 },
      ],
      chapter_archive_items: [],
      initiative_relations: [],
    };

    __setSupabaseClientForTest(makeSupabaseCatalogMock(rowsByTable));

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("source").textContent).toBe("supabase-live");
    });
    expect(screen.getByTestId("count").textContent).toBe("1");

    // Simulate admin approving a second initiative and firing inspira:catalog-updated
    rowsByTable.initiatives = [
      baseInitiative,
      {
        ...baseInitiative,
        slug: "nova-iniciativa-live",
        title: "Nova Iniciativa Live",
        status: "Ativo",
        display_order: 2,
      },
    ];

    await act(async () => {
      notifyCatalogUpdated();
    });

    await waitFor(() => {
      expect(screen.getByTestId("count").textContent).toBe("2");
    });
  });
});
