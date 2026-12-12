// Verify the hosted Data API using only its browser-safe public key.
const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!base || !key || !base.startsWith("https://")) throw new Error("Missing public Supabase configuration");
const headers = { apikey: key };
if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key; // legacy anon JWT
if (key.startsWith("sb_secret_")) throw new Error("Server key forbidden");
for (const table of ["history_chapters", "initiatives", "archive_items", "chapter_initiatives", "chapter_archive_items", "initiative_relations", "archive_initiative_links"]) {
  const response = await fetch(base + "/rest/v1/" + table + "?select=*&limit=1", { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(table + ": " + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error(table + ": expected seeded public catalog");
  console.log("Public catalog OK:", table);
}
for (const table of ["profiles", "initiative_submissions", "member_registrations"]) {
  const response = await fetch(base + "/rest/v1/" + table + "?select=*&limit=1", { headers, signal: AbortSignal.timeout(15000) });
  if (![401,403].includes(response.status)) throw new Error(table + ": anonymous access must be denied, got " + response.status);
  console.log("Anonymous access denied:", table);
}
const rpc = await fetch(base + "/rest/v1/rpc/approve_initiative_submission", { method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({p_submission_id:"00000000-0000-4000-8000-000000000000",p_admin_notes:null}),signal:AbortSignal.timeout(15000) });
if (![401,403,404].includes(rpc.status)) throw new Error("Anonymous approval RPC must be denied: " + rpc.status);
console.log("Live API verification passed.");

const authSettings = await fetch(base + "/auth/v1/settings", { headers, signal: AbortSignal.timeout(15000) });
if (!authSettings.ok) throw new Error("Auth settings endpoint: " + authSettings.status);
const auth = await authSettings.json();
console.log("Auth provider email enabled:", auth.external?.email === true);
console.log("Auth provider Google enabled:", auth.external?.google === true);
if (auth.external?.email !== true) console.warn("Email provider not enabled; configure Auth before release.");
if (auth.external?.google !== true) console.warn("Google OAuth not enabled; configure Auth before release.");
