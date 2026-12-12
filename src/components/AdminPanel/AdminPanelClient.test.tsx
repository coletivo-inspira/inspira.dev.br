import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminPanelClient } from "@/components/AdminPanel/AdminPanelClient";
import * as CatalogProviderModule from "@/components/CatalogProvider/CatalogProvider";
import { hasJpegExifApp1Marker } from "@/lib/mediaSanitizer";
import * as authModule from "@/lib/supabase/auth";
import {
  __resetSupabaseClientForTest,
  __setSupabaseClientForTest,
  type InspiraSupabaseClient,
} from "@/lib/supabase/client";
import * as clientModule from "@/lib/supabase/client";
import * as queriesModule from "@/lib/supabase/queries";
import type {
  AdminChapterLinksSnapshot,
  ArchiveItemRow,
  HistoryChapterRow,
  InitiativeRow,
  InitiativeSubmissionRow,
  MemberRegistrationRow,
  ProfileRow,
} from "@/lib/supabase/types";

function makeSyntheticJpegWithExif(): Uint8Array {
  const soi = [0xff, 0xd8];
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0x00)];
  const app1Exif = [
    0xff, 0xe1, 0x00, 0x0c,
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x49, 0x49, 0x2a, 0x00,
  ];
  const sof0 = [0xff, 0xc0, 0x00, 0x08, 0x08, 0x00, 0x10, 0x00, 0x10, 0x01];
  const sosAndEoi = [0xff, 0xda, 0x00, 0x04, 0x01, 0x00, 0x11, 0x22, 0xff, 0xd9];
  return new Uint8Array([...soi, ...app0, ...app1Exif, ...sof0, ...sosAndEoi]);
}

function makePdfBytes(): Uint8Array {
  return new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj");
}

function makeFile(name: string, type: string, bytes: Uint8Array): File {
  const file = new File([new Uint8Array(bytes)], name, { type });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => bytes.buffer.slice(0),
    });
  }
  return file;
}

const ADMIN_USER = {
  id: "user-admin-1",
  email: "admin@inspira.dev.br",
} as User;

const ADMIN_PROFILE: ProfileRow = {
  id: "user-admin-1",
  email: "admin@inspira.dev.br",
  full_name: "Coordenação Inspira",
  avatar_url: null,
  role: "admin",
  created_at: "2026-12-12T00:00:00Z",
  updated_at: "2026-12-12T00:00:00Z",
};

const MEMBER_PROFILE: ProfileRow = {
  id: "user-member-2",
  email: "membro@inspira.dev.br",
  full_name: "Pessoa Membro",
  avatar_url: null,
  role: "member",
  created_at: "2026-12-12T00:00:00Z",
  updated_at: "2026-12-12T00:00:00Z",
};

const SAMPLE_CHAPTERS: HistoryChapterRow[] = [
  {
    number: 1,
    code: "01",
    anchor_id: "capitulo-01",
    title: "De onde viemos",
    period_label: "Raízes",
    timeline_mark: "Raízes",
    summary: "Resumo do capítulo 1.",
    narrative: ["Parágrafo inicial.", "Segundo parágrafo."],
    epistemic: "memoria-relatada",
    epistemic_note: "Relato fundador",
    published: true,
    sort_order: 1,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const SAMPLE_INITIATIVES: InitiativeRow[] = [
  {
    slug: "festa-inspira",
    title: "Festa Inspira",
    eyebrow: "Origem cultural",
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
    summary: "Encontro fundador em Bonito-MS.",
    cover_media_id: "arq-festa-inspira-capa",
    sections: { oQueE: "Evento inicial." },
    approval_status: "approved",
    is_public: true,
    submitted_by: null,
    reviewed_by: null,
    reviewed_at: null,
    display_order: 1,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
  {
    slug: "hudi-pages",
    title: "Hudi Pages",
    eyebrow: "Tecnologia aberta",
    kind: "produto",
    pillar: "Tecnologia",
    showcase: "Portfolios",
    territory: "Digital",
    year_label: "2025",
    status: "Ativo",
    epistemic: "fato-comprovado",
    epistemic_note: null,
    featured_on_home: true,
    home_order: 3,
    external_href: null,
    stack: "Next.js",
    summary: "Páginas próprias para criadores.",
    cover_media_id: "arq-hudi-pages-capa",
    sections: { oQueE: "Construtor digital." },
    approval_status: "approved",
    is_public: true,
    submitted_by: null,
    reviewed_by: null,
    reviewed_at: null,
    display_order: 2,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const SAMPLE_ARCHIVE: ArchiveItemRow[] = [
  {
    id: "arq-festa-inspira-capa",
    title: "Registro da Festa Inspira",
    project_slug: "festa-inspira",
    event_group_id: "festa-inspira-2016",
    event_group_label: "Festa Inspira 2016",
    year: 2016,
    year_display: "2016",
    territory: "Bonito-MS",
    category: "Festa e celebração",
    caption: "Cartaz inaugural.",
    context_note: null,
    epistemic: "fato-comprovado",
    historical_record: true,
    chapter_number: 1,
    aspect_hint: "landscape",
    media: {
      type: "editorial-representation",
      motif: "cartaz-historico",
      palette: "pop",
      code: "01",
      headline: "Festa Inspira",
      note: "Representação editorial",
    },
    usage_authorized: true,
    authorization_note: "Acervo interno do coletivo",
    provenance: "Arquivo digital 2016",
    confirmation_degree: "confirmado",
    exif_stripped: true,
    sensitive_content_checked: true,
    storage_bucket: null,
    storage_path: null,
    file_mime_type: null,
    is_published: true,
    display_order: 1,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const SAMPLE_LINKS: AdminChapterLinksSnapshot = {
  chapterInitiatives: [
    { chapter_number: 1, initiative_slug: "festa-inspira", sort_order: 1 },
  ],
  chapterArchiveItems: [
    { chapter_number: 1, archive_id: "arq-festa-inspira-capa", sort_order: 1 },
  ],
  initiativeRelations: [],
  archiveInitiativeLinks: [],
};

const SAMPLE_SUBMISSIONS: InitiativeSubmissionRow[] = [
  {
    id: "sub-1",
    user_id: "user-member-2",
    proposed_slug: "cinema-na-praca",
    title: "Cinema na Praça",
    eyebrow: "Mostra aberta",
    kind: "evento",
    pillar: "Cultura",
    territory: "Bonito-MS",
    year_label: "2026",
    proposed_status: "Em desenvolvimento",
    external_href: null,
    stack: null,
    summary: "Sessões ao ar livre com debate comunitário.",
    sections: { oQueE: "Mostra itinerante de cinema." },
    epistemic: "memoria-relatada",
    epistemic_note: null,
    status: "pending",
    admin_notes: null,
    approved_initiative_slug: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const SAMPLE_REGISTRATIONS: MemberRegistrationRow[] = [
  {
    id: "reg-1",
    user_id: "user-member-2",
    submission_type: "project_registration",
    target_initiative_slug: "festa-inspira",
    target_pillar: "Cultura",
    full_name: "Ana Carolina Souza",
    contact_email: "ana.privado@exemplo.org",
    contact_phone: "(67) 99999-0000",
    territory: "Bonito-MS",
    motivation: "Quero apoiar na produção cultural local.",
    availability: "Fins de semana",
    privacy_consent: true,
    status: "pending",
    admin_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const SAMPLE_PROFILES: ProfileRow[] = [ADMIN_PROFILE, MEMBER_PROFILE];

describe("AdminPanelClient", () => {
  let refreshCatalogSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    refreshCatalogSpy = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(CatalogProviderModule, "useLiveCatalog").mockReturnValue({
      snapshot: {
        initiatives: [],
        archive: [],
        chapters: [],
      },
      source: "supabase-live",
      isLoading: false,
      refreshCatalog: refreshCatalogSpy as () => Promise<void>,
    });

    vi.spyOn(clientModule, "isSupabaseConfigured").mockReturnValue(true);
    vi.spyOn(authModule, "getCurrentUserSession").mockResolvedValue({
      user: ADMIN_USER,
      profile: ADMIN_PROFILE,
      role: "admin",
      error: null,
    });
    vi.spyOn(authModule, "signOutUser").mockResolvedValue({
      ok: true,
      error: null,
    });

    vi.spyOn(queriesModule, "listAllChaptersAdmin").mockResolvedValue(
      SAMPLE_CHAPTERS,
    );
    vi.spyOn(queriesModule, "listAllInitiativesAdmin").mockResolvedValue(
      SAMPLE_INITIATIVES,
    );
    vi.spyOn(queriesModule, "listAllArchiveAdmin").mockResolvedValue(
      SAMPLE_ARCHIVE,
    );
    vi.spyOn(queriesModule, "getChapterLinksAdmin").mockResolvedValue(
      SAMPLE_LINKS,
    );
    vi.spyOn(queriesModule, "listAllSubmissionsAdmin").mockResolvedValue(
      SAMPLE_SUBMISSIONS,
    );
    vi.spyOn(queriesModule, "listAllRegistrationsAdmin").mockResolvedValue(
      SAMPLE_REGISTRATIONS,
    );
    vi.spyOn(queriesModule, "listProfilesAdmin").mockResolvedValue(
      SAMPLE_PROFILES,
    );
  });

  afterEach(() => {
    __resetSupabaseClientForTest();
    vi.restoreAllMocks();
  });

  it("blocks access when Supabase is unconfigured, unauthenticated, or user role is member", async () => {
    // 1. Unconfigured
    vi.spyOn(clientModule, "isSupabaseConfigured").mockReturnValue(false);
    const { unmount } = render(<AdminPanelClient />);

    await waitFor(() => {
      expect(
        screen.getByText(/Acesso restrito a administradores/i),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(queriesModule.listAllRegistrationsAdmin).not.toHaveBeenCalled();
    unmount();

    // 2. Unauthenticated
    vi.spyOn(clientModule, "isSupabaseConfigured").mockReturnValue(true);
    vi.spyOn(authModule, "getCurrentUserSession").mockResolvedValue({
      user: null,
      profile: null,
      role: null,
      error: null,
    });
    const unauth = render(<AdminPanelClient />);
    await waitFor(() => {
      expect(
        screen.getByText(/Sessão não autenticada/i),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    unauth.unmount();

    // 3. Authenticated non-admin member
    vi.spyOn(authModule, "getCurrentUserSession").mockResolvedValue({
      user: { id: "user-member-2", email: "membro@inspira.dev.br" } as User,
      profile: MEMBER_PROFILE,
      role: "member",
      error: null,
    });
    render(<AdminPanelClient />);
    await waitFor(() => {
      expect(screen.getByText(/Acesso negado/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.queryByText(/ana\.privado@exemplo\.org/i)).not.toBeInTheDocument();
  });

  it("supports accessible keyboard tab navigation and saves chapter edits with live refresh", async () => {
    const upsertChapterSpy = vi
      .spyOn(queriesModule, "upsertChapterAdmin")
      .mockResolvedValue({
        data: { ...SAMPLE_CHAPTERS[0], title: "De onde viemos — atualizado" },
        error: null,
      });

    render(<AdminPanelClient />);

    const tablist = await screen.findByRole("tablist", {
      name: /Seções do painel administrativo/i,
    });
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs).toHaveLength(6);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    const titleInput = screen.getByLabelText("Título do capítulo");
    // Aguarda a hidratação do formulário pelo capítulo carregado.
    await waitFor(() => expect(titleInput).toHaveValue(SAMPLE_CHAPTERS[0].title));
    fireEvent.change(titleInput, {
      target: { value: "De onde viemos — atualizado" },
    });
    expect(titleInput).toHaveValue("De onde viemos — atualizado");
    fireEvent.click(screen.getByRole("button", { name: "Salvar capítulo" }));

    await waitFor(() => {
      expect(upsertChapterSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          number: 1,
          title: "De onde viemos — atualizado",
        }),
      );
      expect(refreshCatalogSpy).toHaveBeenCalledTimes(1);
    });

    // Keyboard navigation across tabs
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(tabs[5]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[5], { key: "Home" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("creates, edits, and handles FK delete protection on initiatives", async () => {
    const upsertInitSpy = vi
      .spyOn(queriesModule, "upsertInitiativeAdmin")
      .mockResolvedValue({
        data: {
          ...SAMPLE_INITIATIVES[0],
          slug: "oficina-aberta",
          title: "Oficina Aberta",
        },
        error: null,
      });
    const deleteInitSpy = vi
      .spyOn(queriesModule, "deleteInitiativeAdmin")
      .mockResolvedValueOnce({
        ok: false,
        error:
          "Não é possível excluir esta iniciativa porque existem registros do Arquivo Vivo vinculados a ela (project_slug). Desvincule ou remova os registros do acervo antes de excluir.",
      })
      .mockResolvedValueOnce({ ok: true, error: null });

    render(<AdminPanelClient />);
    await screen.findByRole("tab", { name: /Iniciativas/i });
    fireEvent.click(screen.getByRole("tab", { name: /Iniciativas/i }));

    // Edit existing and trigger FK delete error
    await screen.findByDisplayValue("Festa Inspira");
    fireEvent.click(
      screen.getByRole("button", { name: "Excluir iniciativa" }),
    );
    await waitFor(() => {
      expect(deleteInitSpy).toHaveBeenCalledWith("festa-inspira");
      expect(
        screen.getByText(/existem registros do Arquivo Vivo vinculados/i),
      ).toBeInTheDocument();
    });

    // Create new initiative
    fireEvent.click(screen.getByRole("button", { name: "+ Nova iniciativa" }));
    fireEvent.change(screen.getByLabelText("Título da iniciativa"), {
      target: { value: "Oficina Aberta" },
    });
    fireEvent.change(screen.getByLabelText("Subtítulo editorial (eyebrow)"), {
      target: { value: "Cultura · Formação" },
    });
    fireEvent.change(screen.getByLabelText("Resumo público"), {
      target: { value: "Oficina comunitária aberta." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar iniciativa" }));

    await waitFor(() => {
      expect(upsertInitSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: "oficina-aberta",
          title: "Oficina Aberta",
          is_public: true,
        }),
      );
      expect(refreshCatalogSpy).toHaveBeenCalled();
    });

    // Delete succeeds when not referenced
    fireEvent.click(
      screen.getByRole("button", { name: "Excluir iniciativa" }),
    );
    await waitFor(() => {
      expect(deleteInitSpy).toHaveBeenCalledTimes(2);
      expect(refreshCatalogSpy).toHaveBeenCalledTimes(2);
    });
  });

  it("blocks Arquivo Vivo upload without curatorial authorization/provenance or forbidden extension, and strips EXIF on valid JPEG/PDF upload", async () => {
    const uploadedPayloads: Array<{ path: string; body: Blob }> = [];
    const upsertedRows: Array<Record<string, unknown>> = [];

    const mockStorageClient = {
      storage: {
        from: vi.fn(() => ({
          upload: vi.fn(async (path: string, body: Blob) => {
            uploadedPayloads.push({ path, body });
            return { data: { path }, error: null };
          }),
          getPublicUrl: vi.fn((path: string) => ({
            data: {
              publicUrl: `https://projeto.supabase.co/storage/v1/object/public/arquivo-vivo/${path}`,
            },
          })),
          remove: vi.fn(async () => ({ data: [], error: null })),
        })),
      },
      from: vi.fn(() => ({
        upsert: vi.fn((row: Record<string, unknown>) => {
          upsertedRows.push(row);
          return {
            select: vi.fn(() => ({
              single: vi.fn(async () => ({
                data: {
                  ...SAMPLE_ARCHIVE[0],
                  ...row,
                },
                error: null,
              })),
            })),
          };
        }),
      })),
    } as unknown as InspiraSupabaseClient;

    __setSupabaseClientForTest(mockStorageClient);

    render(<AdminPanelClient />);
    await screen.findByRole("tab", { name: /Arquivo Vivo/i });
    fireEvent.click(screen.getByRole("tab", { name: /Arquivo Vivo/i }));

    // 1. Forbidden extension (.xlsx) and missing curatorial authorization blocked
    const badFile = makeFile(
      "lista-convidados.xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
    );
    fireEvent.change(
      screen.getByLabelText("Arquivo (JPEG, PNG, WebP ou PDF)"),
      { target: { files: [badFile] } },
    );
    fireEvent.change(screen.getByLabelText("Título do registro"), {
      target: { value: "Planilha proibida" },
    });
    fireEvent.change(screen.getByLabelText("Legenda editorial"), {
      target: { value: "Legenda teste" },
    });
    fireEvent.change(screen.getByLabelText("Procedência do registro"), {
      target: { value: "ab" },
    });
    fireEvent.change(screen.getByLabelText("Nota de autorização de uso"), {
      target: { value: "ok" },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "Enviar e publicar no Arquivo Vivo",
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toMatch(
        /Extensão "\.xlsx" bloqueada/i,
      );
      expect(screen.getByRole("alert").textContent).toMatch(
        /autorização de uso/i,
      );
    });
    expect(uploadedPayloads).toHaveLength(0);

    // 2. Valid JPEG with EXIF APP1 marker passes curatorial validation, strips EXIF, and refreshes catalog
    const dirtyJpeg = makeSyntheticJpegWithExif();
    expect(hasJpegExifApp1Marker(dirtyJpeg)).toBe(true);
    const validJpegFile = makeFile("foto-oficina.jpg", "image/jpeg", dirtyJpeg);

    fireEvent.change(
      screen.getByLabelText("Arquivo (JPEG, PNG, WebP ou PDF)"),
      { target: { files: [validJpegFile] } },
    );
    fireEvent.change(screen.getByLabelText("Título do registro"), {
      target: { value: "Oficina Aberta 2026" },
    });
    fireEvent.change(screen.getByLabelText("Legenda editorial"), {
      target: { value: "Roda de criação aberta em Bonito-MS." },
    });
    fireEvent.change(screen.getByLabelText("Procedência do registro"), {
      target: { value: "Acervo de comunicação do Coletivo Inspira" },
    });
    fireEvent.change(screen.getByLabelText("Nota de autorização de uso"), {
      target: { value: "Autorização registrada em oficina aberta" },
    });
    fireEvent.click(
      screen.getByLabelText(/Autorização de uso confirmada/i),
    );
    fireEvent.click(
      screen.getByLabelText(/Declaração anti-dados sensíveis/i),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Enviar e publicar no Arquivo Vivo",
      }),
    );

    await waitFor(() => {
      expect(uploadedPayloads).toHaveLength(1);
      expect(upsertedRows).toHaveLength(1);
      expect(refreshCatalogSpy).toHaveBeenCalledTimes(1);
    });

    const uploadedBytes = new Uint8Array(
      await uploadedPayloads[0].body.arrayBuffer(),
    );
    expect(hasJpegExifApp1Marker(uploadedBytes)).toBe(false);
    expect(upsertedRows[0].exif_stripped).toBe(true);
    expect(upsertedRows[0].usage_authorized).toBe(true);
    expect(upsertedRows[0].sensitive_content_checked).toBe(true);

    // 3. Valid PDF upload also passes
    const validPdfFile = makeFile(
      "programa-cultural.pdf",
      "application/pdf",
      makePdfBytes(),
    );
    fireEvent.change(
      screen.getByLabelText("Arquivo (JPEG, PNG, WebP ou PDF)"),
      { target: { files: [validPdfFile] } },
    );
    fireEvent.change(screen.getByLabelText("Título do registro"), {
      target: { value: "Programa Cultural 2026" },
    });
    fireEvent.change(screen.getByLabelText("Legenda editorial"), {
      target: { value: "Programação pública impressa." },
    });
    fireEvent.change(screen.getByLabelText("Procedência do registro"), {
      target: { value: "Arquivo digital institucional" },
    });
    fireEvent.change(screen.getByLabelText("Nota de autorização de uso"), {
      target: { value: "Material público de divulgação" },
    });
    fireEvent.click(
      screen.getByLabelText(/Autorização de uso confirmada/i),
    );
    fireEvent.click(
      screen.getByLabelText(/Declaração anti-dados sensíveis/i),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Enviar e publicar no Arquivo Vivo",
      }),
    );

    await waitFor(() => {
      expect(uploadedPayloads).toHaveLength(2);
      expect(upsertedRows[1].file_mime_type).toBe("application/pdf");
      expect(refreshCatalogSpy).toHaveBeenCalledTimes(2);
    });
  });

  it("syncs chapter links, initiative relations, and archive_initiative_links", async () => {
    const syncChapSpy = vi
      .spyOn(queriesModule, "syncChapterLinksAdmin")
      .mockResolvedValue({ ok: true, error: null });
    const syncInitSpy = vi
      .spyOn(queriesModule, "syncInitiativeRelationsAdmin")
      .mockResolvedValue({ ok: true, error: null });

    render(<AdminPanelClient />);
    await screen.findByRole("tab", { name: /Vínculos/i });
    fireEvent.click(screen.getByRole("tab", { name: /Vínculos/i }));

    // Toggle Hudi Pages inside chapter links
    const chapHudiCheckbox = await screen.findByLabelText(/Hudi Pages/i, {
      selector: "#chap-init-hudi-pages",
    });
    fireEvent.click(chapHudiCheckbox);
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar vínculos do capítulo" }),
    );

    await waitFor(() => {
      expect(syncChapSpy).toHaveBeenCalledWith(
        1,
        ["festa-inspira", "hudi-pages"],
        ["arq-festa-inspira-capa"],
      );
      expect(refreshCatalogSpy).toHaveBeenCalled();
    });

    // Toggle related initiative & archive link
    const relCheckbox = screen.getByLabelText(/Hudi Pages/i, {
      selector: "#rel-init-hudi-pages",
    });
    const archCheckbox = screen.getByLabelText(/Registro da Festa Inspira/i, {
      selector: "#init-arch-arq-festa-inspira-capa",
    });
    fireEvent.click(relCheckbox);
    fireEvent.click(archCheckbox);
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar vínculos da iniciativa" }),
    );

    await waitFor(() => {
      expect(syncInitSpy).toHaveBeenCalledWith(
        "festa-inspira",
        ["hudi-pages"],
        ["arq-festa-inspira-capa"],
      );
    });
  });

  it("approves member initiative submissions (public + live refresh) and keeps registrations private", async () => {
    const approveSubSpy = vi
      .spyOn(queriesModule, "approveInitiativeSubmissionAdmin")
      .mockResolvedValue({ data: "cinema-na-praca", error: null });
    const reviewRegSpy = vi
      .spyOn(queriesModule, "reviewRegistrationAdmin")
      .mockResolvedValue({
        data: { ...SAMPLE_REGISTRATIONS[0], status: "approved" },
        error: null,
      });

    render(<AdminPanelClient />);
    await screen.findByRole("tab", { name: /Aprovações/i });
    fireEvent.click(screen.getByRole("tab", { name: /Aprovações/i }));

    // Approve initiative submission
    fireEvent.change(
      await screen.findByLabelText("Observações da moderação (opcional)"),
      { target: { value: "Aprovada pela curadoria." } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Aprovar e publicar iniciativa" }),
    );

    await waitFor(() => {
      expect(approveSubSpy).toHaveBeenCalledWith(
        "sub-1",
        "Aprovada pela curadoria.",
      );
      expect(refreshCatalogSpy).toHaveBeenCalledTimes(1);
    });

    // Approve private member registration (does NOT publish or call refreshCatalog)
    fireEvent.change(
      screen.getByLabelText(
        "Observações internas (visível ao membro e admins)",
      ),
      { target: { value: "Boas-vindas no grupo de produção." } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Aprovar inscrição (manter privada)",
      }),
    );

    await waitFor(() => {
      expect(reviewRegSpy).toHaveBeenCalledWith(
        "reg-1",
        "approved",
        "Boas-vindas no grupo de produção.",
      );
      expect(
        screen.getByText(/permanecem estritamente privados/i),
      ).toBeInTheDocument();
    });
    expect(refreshCatalogSpy).toHaveBeenCalledTimes(1);
  });

  it("updates user roles and prevents accidental single-admin lock-out", async () => {
    const updateRoleSpy = vi
      .spyOn(queriesModule, "updateUserRoleAdmin")
      .mockResolvedValue({
        data: { ...MEMBER_PROFILE, role: "admin" },
        error: null,
      });

    render(<AdminPanelClient />);
    await screen.findByRole("tab", { name: /Usuários & Papéis/i });
    fireEvent.click(screen.getByRole("tab", { name: /Usuários & Papéis/i }));

    // Attempting to demote the only admin triggers lock-out protection
    const adminSelect = await screen.findByLabelText(/Papel de Coordenação Inspira/i);
    fireEvent.change(adminSelect, { target: { value: "member" } });
    const rows = screen.getAllByRole("row");
    const adminRow = rows[1];
    fireEvent.click(
      within(adminRow).getByRole("button", { name: "Atualizar papel" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/existe apenas 1 administrador ativo/i),
      ).toBeInTheDocument();
    });
    expect(updateRoleSpy).not.toHaveBeenCalled();

    // Promoting member -> admin succeeds cleanly
    const memberSelect = screen.getByLabelText(/Papel de Pessoa Membro/i);
    fireEvent.change(memberSelect, { target: { value: "admin" } });
    const memberRow = rows[2];
    fireEvent.click(
      within(memberRow).getByRole("button", { name: "Atualizar papel" }),
    );

    await waitFor(() => {
      expect(updateRoleSpy).toHaveBeenCalledWith("user-member-2", "admin");
    });
  });
});
