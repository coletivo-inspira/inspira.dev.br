import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type InspiraSupabaseClient = SupabaseClient<Database>;

let cachedClient: InspiraSupabaseClient | null = null;
let cachedConfigKey: string | null = null;
let testOverrideClient: InspiraSupabaseClient | null | undefined = undefined;

function readEnvConfig(): { url: string; anonKey: string } | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (!rawUrl || !rawAnonKey) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url: rawUrl, anonKey: rawAnonKey };
}

export function isSupabaseConfigured(): boolean {
  if (testOverrideClient !== undefined) {
    return testOverrideClient !== null;
  }
  return readEnvConfig() !== null;
}

export function getSupabaseClient(): InspiraSupabaseClient | null {
  if (testOverrideClient !== undefined) {
    return testOverrideClient;
  }

  const config = readEnvConfig();
  if (!config) {
    cachedClient = null;
    cachedConfigKey = null;
    return null;
  }

  const nextKey = `${config.url}::${config.anonKey}`;
  if (cachedClient && cachedConfigKey === nextKey) {
    return cachedClient;
  }

  cachedClient = createClient<Database>(config.url, config.anonKey, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedConfigKey = nextKey;
  return cachedClient;
}

/**
 * Helper exclusivo de testes offline/mock para injetar ou limpar um cliente Supabase simulado.
 */
export function __setSupabaseClientForTest(
  client: InspiraSupabaseClient | null,
): void {
  testOverrideClient = client;
}

export function __resetSupabaseClientForTest(): void {
  testOverrideClient = undefined;
  cachedClient = null;
  cachedConfigKey = null;
}
