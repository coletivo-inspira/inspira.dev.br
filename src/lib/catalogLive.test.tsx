import { ProjectsSection } from "@/components/Projects/ProjectsSection";
import { sanitizePublicHref } from "@/domain/mediaAdapter";
import type { CreateInitiativeSubmissionInput, UpsertInitiativeInput } from "@/lib/supabase/types";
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
  getInitiativeViewFromSnapshot,
  listArchiveRecordsFromSnapshot,
  getStaticCatalogSnapshot,
  isStaticInitiativeSlug,
} from "@/lib/catalogLive";
import {
  __resetSupabaseClientForTest,
  __setSupabaseClientForTest,
  type InspiraSupabaseClient,
} from "@/lib/supabase/client";
import { createInitiativeSubmission, fetchLiveCatalogSnapshot, notifyCatalogUpdated, upsertInitiativeAdmin } from "@/lib/supabase/queries";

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

describe("Gate 2: catálogo público", () => {
  afterEach(() => { __resetSupabaseClientForTest(); });

  function fixture() {
    const chapter = { number: 1, title: "História", narrative: [], code: "01", anchor_id: "capitulo-01" };
    const initiative = {
      slug: "a", title: "Iniciativa A", eyebrow: "Projeto", summary: "Resumo", kind: "projeto",
      pillar: "Cultura", showcase: "Festas", territory: "Bonito-MS", status: "Ativo",
      epistemic: "memoria-relatada", year_label: "2026", sections: {}, cover_media_id: "good",
      featured_on_home: true, home_order: 1, display_order: 30, external_href: "javascript:alert(1)",
    };
    const archive = {
      id: "good", title: "Registro", project_slug: "b", event_group_id: "group",
      event_group_label: "Grupo", year: 2026, year_display: "2026", territory: "Bonito-MS",
      category: "Documento e memória", caption: "Registro", epistemic: "memoria-relatada",
      historical_record: false, chapter_number: null, aspect_hint: "landscape",
      media: { type: "local", src: "/image/image1.png", width: 100, height: 100 },
    };
    return { chapter, initiative, archive };
  }

  it.each(["javascript:alert(1)", "java\tscript:alert(1)", "data:text/html,x", "//example.com", "/\\example.com", "ftp://example.com", "https://"])("C-03 rejeita link inseguro %s na escrita", async (href) => {
    expect(sanitizePublicHref(href)).toBeUndefined();
    const client = makeSupabaseCatalogMock({});
    __setSupabaseClientForTest(client);
    const member = await createInitiativeSubmission({ externalHref: href } as CreateInitiativeSubmissionInput);
    const admin = await upsertInitiativeAdmin({ external_href: href } as UpsertInitiativeInput);
    expect(member.error).toMatch(/link HTTP/);
    expect(admin.error).toMatch(/link HTTP/);
    expect(client.from).not.toHaveBeenCalled();
  });

  it("C-03 preserva HTTP(S) e caminho interno", () => {
    expect(sanitizePublicHref("https://inspira.dev.br/")).toBe("https://inspira.dev.br/");
    expect(sanitizePublicHref("http://localhost:3000/")).toBe("http://localhost:3000/");
    expect(sanitizePublicHref("/projetos/")).toBe("/projetos/");
  });

  it("C-04/C-06/C-07 integra vínculos, filtra mídia inválida e ordena destaques consistentemente", async () => {
    const { chapter, initiative, archive } = fixture();
    const a = initiative;
    const b = { ...a, slug: "b", title: "Iniciativa B", featured_on_home: false, display_order: 20, home_order: null };
    const c = { ...a, slug: "c", title: "Iniciativa C", home_order: 2, display_order: 10 };
    for (const order of [[a,b,c],[b,c,a],[c,a,b],[c,b,a],[a,c,b],[b,a,c]]) {
      __setSupabaseClientForTest(makeSupabaseCatalogMock({
        history_chapters: [chapter], initiatives: order,
        archive_items: [
          archive,
          { ...archive, id: "null", media: null },
          { ...archive, id: "blocked", media: { ...archive.media, src: "javascript:alert(1)" } },
          { ...archive, id: "broken", media: { type: "editorial-representation" } },
        ],
        archive_initiative_links: [
          { archive_id: "good", initiative_slug: "a" },
          { archive_id: "good", initiative_slug: "b" },
          { archive_id: "null", initiative_slug: "a" },
        ],
      }));
      const snapshot = await fetchLiveCatalogSnapshot();
      expect(snapshot).not.toBeNull();
      if (!snapshot) throw new Error("Snapshot ausente");
      expect(snapshot.initiatives.map((item) => item.slug)).toEqual(["a","c","b"]);
      expect(snapshot.archive.map((item) => item.id)).toEqual(["good"]);
      expect(snapshot.initiatives[0].externalHref).toBeUndefined();
      expect(getInitiativeViewFromSnapshot(snapshot, "a")?.gallery.map((item) => item.id)).toEqual(["good"]);
      expect(getInitiativeViewFromSnapshot(snapshot, "b")?.gallery.map((item) => item.id)).toEqual(["good"]);
      const filteredArchive = listArchiveRecordsFromSnapshot(snapshot, { projectSlug: "a" });
      expect(filteredArchive.items.map((item) => item.id)).toEqual(["good"]);
      expect(filteredArchive.facets.projects.map((item) => item.slug)).toEqual(["a", "b"]);
    }
  });

  it("C-03 renderiza a ficha interna em vez do link inseguro da vitrine", async () => {
    const { chapter, initiative } = fixture();
    __setSupabaseClientForTest(makeSupabaseCatalogMock({
      history_chapters: [chapter], initiatives: [initiative],
    }));
    render(<CatalogProvider><ProjectsSection selectedFilter="Todos" onFilterChange={() => {}} /></CatalogProvider>);
    const link = await screen.findByRole("link", { name: /Iniciativa A/ });
    expect(link.getAttribute("href")).toBe("/projetos/ver/?slug=a");
  });
});
