import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { archiveItems } from "@/data/archive";
import { historyChapters } from "@/data/chapters";
import { initiatives } from "@/data/initiatives";

const REPO_ROOT = path.resolve(__dirname, "../..");
const MIGRATIONS_DIR = path.join(REPO_ROOT, "supabase", "migrations");
const SRC_DIR = path.join(REPO_ROOT, "src");

const EXPECTED_TABLES = [
  "profiles",
  "history_chapters",
  "initiatives",
  "archive_items",
  "chapter_initiatives",
  "chapter_archive_items",
  "initiative_relations",
  "archive_initiative_links",
  "initiative_submissions",
  "member_registrations",
] as const;

function walkSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkSourceFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function readMigration(filename: string): string {
  const filePath = path.join(MIGRATIONS_DIR, filename);
  expect(fs.existsSync(filePath), `Missing migration ${filePath}`).toBe(true);
  return fs.readFileSync(filePath, "utf8");
}

describe("M1-DB: SQL migrations, RLS, Storage, Seed & Env security", () => {
  it("contains all 4 hosted migration versions in supabase/migrations/", () => {
    expect(
      fs.existsSync(path.join(MIGRATIONS_DIR, "20261212120102_initial_schema.sql")),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(MIGRATIONS_DIR, "20261212120106_rls_and_storage.sql")),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(MIGRATIONS_DIR, "20261212120110_seed_catalog.sql")),
    ).toBe(true);
    const hardening = readMigration("20261212120234_harden_function_execute.sql");
    expect(hardening).toContain("FROM PUBLIC, anon");
    expect(fs.readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith(".sql")).sort()).toEqual([
      "20261212120102_initial_schema.sql",
      "20261212120106_rls_and_storage.sql",
      "20261212120110_seed_catalog.sql",
      "20261212120234_harden_function_execute.sql",
    ]);
  });

  it("defines all 10 tables, triggers, MIME allowlist, and archive_publish_guardrail in initial_schema.sql", () => {
    const schemaSql = readMigration("20261212120102_initial_schema.sql");

    for (const table of EXPECTED_TABLES) {
      expect(schemaSql).toMatch(
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`),
      );
    }

    // Triggers on profiles
    expect(schemaSql).toContain("on_auth_user_created");
    expect(schemaSql).toMatch(/role\b[\s\S]*'member'/);
    expect(schemaSql).toContain("prevent_non_admin_role_change");
    expect(schemaSql).toMatch(
      /NEW\.role\s+IS\s+DISTINCT\s+FROM\s+OLD\.role[\s\S]*auth\.uid\(\)\s+IS\s+NOT\s+NULL[\s\S]*NOT\s+public\.is_admin\(\)/i,
    );

    // archive_items guardrails
    expect(schemaSql).toContain("CONSTRAINT archive_allowed_mime CHECK");
    expect(schemaSql).toContain("'image/jpeg'");
    expect(schemaSql).toContain("'image/png'");
    expect(schemaSql).toContain("'image/webp'");
    expect(schemaSql).toContain("'application/pdf'");

    expect(schemaSql).toContain("CONSTRAINT archive_publish_guardrail CHECK");
    expect(schemaSql).toContain("usage_authorized = true");
    expect(schemaSql).toContain("sensitive_content_checked = true");
    expect(schemaSql).toContain("authorization_note");
    expect(schemaSql).toContain("provenance");
    expect(schemaSql).toContain("confirmation_degree");
    expect(schemaSql).toContain("exif_stripped = true");
    expect(schemaSql).toContain("file_mime_type");
    expect(schemaSql).toContain("media->>'mediaType'");

    // initiative_submissions extra fields
    expect(schemaSql).toMatch(/CREATE TABLE IF NOT EXISTS public\.initiative_submissions[\s\S]*proposed_status/);
    expect(schemaSql).toMatch(/CREATE TABLE IF NOT EXISTS public\.initiative_submissions[\s\S]*external_href/);
    expect(schemaSql).toMatch(/CREATE TABLE IF NOT EXISTS public\.initiative_submissions[\s\S]*stack/);
  });

  it("enables RLS on all 10 tables, isolates member_registrations, defines approve_initiative_submission and arquivo-vivo bucket", () => {
    const rlsSql = readMigration("20261212120106_rls_and_storage.sql");

    // is_admin()
    expect(rlsSql).toMatch(/CREATE OR REPLACE FUNCTION public\.is_admin\(\)/);
    expect(rlsSql).toContain("SECURITY DEFINER");
    expect(rlsSql).toContain("STABLE");
    expect(rlsSql).toContain("SET search_path = public");

    // RLS enabled on all 10 tables
    for (const table of EXPECTED_TABLES) {
      expect(rlsSql).toMatch(
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`),
      );
    }

    // member_registrations must NEVER have an anon SELECT policy
    expect(rlsSql).toContain("REVOKE ALL ON public.member_registrations FROM anon;");
    const memberSelectBlock = rlsSql.match(
      /CREATE POLICY "member_registrations_select_own_or_admin"[\s\S]*?;/,
    );
    expect(memberSelectBlock).not.toBeNull();
    expect(memberSelectBlock![0]).toContain("TO authenticated");
    expect(memberSelectBlock![0]).not.toMatch(/\bTO\s+anon\b/i);
    expect(memberSelectBlock![0]).not.toMatch(/\bTO\s+public\b/i);
    expect(memberSelectBlock![0]).toMatch(/auth\.uid\(\)\)\s*=\s*user_id\s+OR\s+public\.is_admin\(\)/);

    // approve_initiative_submission inserts initiatives BEFORE archive_items
    const rpcIdx = rlsSql.indexOf("CREATE OR REPLACE FUNCTION public.approve_initiative_submission");
    expect(rpcIdx).toBeGreaterThan(-1);
    const rpcBody = rlsSql.slice(rpcIdx);
    const insertInitIdx = rpcBody.indexOf("INSERT INTO public.initiatives");
    const insertArchIdx = rpcBody.indexOf("INSERT INTO public.archive_items");
    const updateSubIdx = rpcBody.indexOf("UPDATE public.initiative_submissions");
    expect(insertInitIdx).toBeGreaterThan(-1);
    expect(insertArchIdx).toBeGreaterThan(insertInitIdx);
    expect(updateSubIdx).toBeGreaterThan(insertArchIdx);

    // Storage bucket arquivo-vivo
    expect(rlsSql).toContain("'arquivo-vivo'");
    expect(rlsSql).toContain("10485760");
    expect(rlsSql).toContain("arquivo_vivo_storage_public_select");
    expect(rlsSql).toContain("arquivo_vivo_storage_admin_insert");
    expect(rlsSql).toContain("arquivo_vivo_storage_admin_update");
    expect(rlsSql).toContain("arquivo_vivo_storage_admin_delete");
  });

  it("seeds all 7 chapters, 23 initiatives, 27 archive items, and relational links faithfully", () => {
    const seedSql = readMigration("20261212120110_seed_catalog.sql");

    // 7 chapters
    expect(historyChapters).toHaveLength(7);
    for (const chapter of historyChapters) {
      expect(seedSql).toContain(`(${chapter.number}, '${chapter.code}', '${chapter.anchorId}'`);
      for (const slug of chapter.initiativeSlugs) {
        expect(seedSql).toContain(`(${chapter.number}, '${slug}'`);
      }
      for (const archiveId of chapter.archiveIds) {
        expect(seedSql).toContain(`(${chapter.number}, '${archiveId}'`);
      }
    }

    // 23 initiatives
    expect(initiatives).toHaveLength(23);
    for (const item of initiatives) {
      expect(seedSql).toContain(`'${item.slug}'`);
      for (const rel of item.relatedSlugs ?? []) {
        expect(seedSql).toContain(`('${item.slug}', '${rel}'`);
      }
    }

    // tarore invariant in seed
    expect(seedSql).toMatch(
      /\('tarore',\s*'Taroré'[\s\S]*?'A confirmar',\s*'hipotese-historica'/,
    );
    expect(seedSql).not.toMatch(
      /\('tarore',\s*'Taroré'[^\n]*'Ativo'/,
    );

    // home_order 1, 2, 3 invariant
    expect(seedSql).toMatch(/\('canto-dos-passaros'[\s\S]*?true,\s*1,/);
    expect(seedSql).toMatch(/\('olhares'[\s\S]*?true,\s*2,/);
    expect(seedSql).toMatch(/\('hudi-pages'[\s\S]*?true,\s*3,/);

    // 27 archive items
    expect(archiveItems).toHaveLength(27);
    for (const record of archiveItems) {
      expect(seedSql).toContain(`'${record.id}'`);
      expect(seedSql).toContain(`('${record.id}', '${record.projectSlug}')`);
    }
  });

  it("enforces .env.example, .gitignore, and zero server secret references in src/", () => {
    const envExamplePath = path.join(REPO_ROOT, ".env.example");
    expect(fs.existsSync(envExamplePath)).toBe(true);
    const envContent = fs.readFileSync(envExamplePath, "utf8");
    const nonCommentLines = envContent
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"));

    expect(nonCommentLines).toEqual([
      "NEXT_PUBLIC_SUPABASE_URL=",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY=",
      "NEXT_PUBLIC_IMPACT_URL=",
      "NEXT_PUBLIC_BASE_PATH=",
    ]);

    const gitignoreContent = fs.readFileSync(path.join(REPO_ROOT, ".gitignore"), "utf8");
    expect(gitignoreContent).toMatch(/^\.env$/m);
    expect(gitignoreContent).toMatch(/^\.env\.\*$/m);
    expect(gitignoreContent).toMatch(/^!\.env\.example$/m);

    const forbiddenSecretKey = ["service", "role"].join("_");
    expect(envContent.toLowerCase()).not.toContain(forbiddenSecretKey);

    const srcFiles = walkSourceFiles(SRC_DIR);
    for (const filePath of srcFiles) {
      const text = fs.readFileSync(filePath, "utf8");
      expect(
        text.toLowerCase(),
        `Forbidden secret reference found in ${filePath}`,
      ).not.toContain(forbiddenSecretKey);
    }
  });
});

describe("Gate 2: C-08a", () => {
  it("exige EXIF para mídia local mesmo quando MIME e mediaType estão ausentes", () => {
    const sql = readMigration("20261212120102_initial_schema.sql");
    const guard = sql.slice(sql.indexOf("CONSTRAINT archive_publish_guardrail CHECK"), sql.indexOf("CREATE INDEX IF NOT EXISTS archive_items_project_slug_idx"));
    expect(guard.replace(/\s+/g, " ")).toContain(
      "AND ( coalesce(media->>'type', '') <> 'local' OR coalesce(media->>'mediaType', '') = 'document' )",
    );
    expect(guard).toContain("OR exif_stripped = true");
    // COALESCE evita que NULL transforme um CHECK em UNKNOWN (aceito pelo Postgres).
    expect(guard).toContain("coalesce(file_mime_type, '') NOT LIKE 'image/%'");
  });
});
