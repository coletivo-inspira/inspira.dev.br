import type { Session, User } from "@supabase/supabase-js";
import { withBasePath } from "@/lib/basePath";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { ProfileRow, UserRole } from "@/lib/supabase/types";

export interface AuthActionResult {
  ok: boolean;
  error: string | null;
}

export interface AuthCallbackResolution {
  session: Session | null;
  error: string | null;
  hadCallbackParams: boolean;
}

export interface CurrentUserSessionResult {
  user: User | null;
  profile: ProfileRow | null;
  role: UserRole | null;
  error: string | null;
}

const CALLBACK_QUERY_PARAMS = [
  "code",
  "error",
  "error_code",
  "error_description",
  "state",
  "type",
  "token_hash",
] as const;

export function getAuthRedirectUrl(): string {
  const path = withBasePath("/entrar/");
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}

function mapAuthErrorToPortuguese(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Muitas tentativas em sequência. Aguarde alguns instantes antes de tentar novamente.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Credenciais inválidas. Solicite um novo link mágico ou tente novamente.";
  }
  if (lower.includes("email") && lower.includes("invalid")) {
    return "Informe um endereço de e-mail válido.";
  }
  if (lower.includes("access_denied")) {
    return "Acesso cancelado pelo provedor de autenticação.";
  }
  return message;
}

export async function signInWithMagicLink(
  email: string,
): Promise<AuthActionResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return {
      ok: false,
      error: "Informe um endereço de e-mail válido para receber o link mágico.",
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error:
        "Autenticação indisponível no modo de prévia estática (Supabase não configurado).",
    };
  }

  try {
    const { error } = await client.auth.signInWithOtp({
      email: normalized,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      return {
        ok: false,
        error: mapAuthErrorToPortuguese(error.message),
      };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthErrorToPortuguese(err.message)
          : "Não foi possível enviar o link mágico.",
    };
  }
}

export async function signInWithSocial(provider: "google" | "github"): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error:
        "Autenticação indisponível no modo de prévia estática (Supabase não configurado).",
    };
  }

  try {
    const { error } = await client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      return {
        ok: false,
        error: mapAuthErrorToPortuguese(error.message),
      };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthErrorToPortuguese(err.message)
          : "Não foi possível iniciar o login com o provedor escolhido.",
    };
  }
}

export async function signInWithGoogle(): Promise<AuthActionResult> {
  return signInWithSocial("google");
}

/**
 * Resolve o retorno PKCE/OAuth sem chamar exchangeCodeForSession() manualmente,
 * pois detectSessionInUrl: true já realiza a troca de código uma única vez.
 */
export async function resolveAuthCallback(): Promise<AuthCallbackResolution> {
  let urlError: string | null = null;
  let hadCallbackParams = false;

  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    const errorParam = url.searchParams.get("error");
    const errorDescParam = url.searchParams.get("error_description");

    if (errorDescParam || errorParam) {
      urlError = mapAuthErrorToPortuguese(
        errorDescParam ?? errorParam ?? "Erro de autenticação.",
      );
    }

    for (const key of CALLBACK_QUERY_PARAMS) {
      if (url.searchParams.has(key)) {
        hadCallbackParams = true;
        break;
      }
    }

    const client = getSupabaseClient();
    let session: Session | null = null;
    let sessionError: string | null = null;

    if (client) {
      try {
        const { data, error } = await client.auth.getSession();
        session = data.session ?? null;
        if (error) {
          sessionError = mapAuthErrorToPortuguese(error.message);
        }
      } catch (err) {
        sessionError =
          err instanceof Error
            ? mapAuthErrorToPortuguese(err.message)
            : "Falha ao ler sessão autenticada.";
      }
    }

    if (hadCallbackParams) {
      for (const key of CALLBACK_QUERY_PARAMS) {
        url.searchParams.delete(key);
      }
      const nextSearch = url.searchParams.toString();
      const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ""}${url.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }

    return {
      session,
      error: urlError ?? sessionError,
      hadCallbackParams,
    };
  }

  return {
    session: null,
    error: null,
    hadCallbackParams: false,
  };
}

function extractUserMetaString(user: User, key: string): string | null {
  const meta = user.user_metadata;
  if (!meta || typeof meta !== "object") return null;
  const value = (meta as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

export async function getCurrentUserSession(): Promise<CurrentUserSessionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      user: null,
      profile: null,
      role: null,
      error: null,
    };
  }

  try {
    const sessionRes = await client.auth.getSession();
    let user: User | null = sessionRes.data.session?.user ?? null;

    if (!user && typeof client.auth.getUser === "function") {
      const userRes = await client.auth.getUser();
      user = userRes.data.user ?? null;
    }

    if (!user) {
      return {
        user: null,
        profile: null,
        role: null,
        error: sessionRes.error
          ? mapAuthErrorToPortuguese(sessionRes.error.message)
          : null,
      };
    }

    const { data: existingProfile, error: selectError } = await client
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (existingProfile) {
      return {
        user,
        profile: existingProfile,
        role: existingProfile.role,
        error: null,
      };
    }

    if (selectError) {
      return {
        user,
        profile: null,
        role: "member",
        error: selectError.message,
      };
    }

    const { data: insertedProfile, error: insertError } = await client
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email ?? null,
        full_name:
          extractUserMetaString(user, "full_name") ??
          extractUserMetaString(user, "name"),
        avatar_url: extractUserMetaString(user, "avatar_url"),
        role: "member",
      })
      .select("*")
      .single();

    if (insertError || !insertedProfile) {
      return {
        user,
        profile: null,
        role: "member",
        error:
          insertError?.message ??
          "Não foi possível inicializar o perfil de membro.",
      };
    }

    return {
      user,
      profile: insertedProfile,
      role: insertedProfile.role,
      error: null,
    };
  } catch (err) {
    return {
      user: null,
      profile: null,
      role: null,
      error:
        err instanceof Error
          ? mapAuthErrorToPortuguese(err.message)
          : "Erro ao verificar a sessão atual.",
    };
  }
}

export async function signOutUser(): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: true, error: null };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return { ok: false, error: mapAuthErrorToPortuguese(error.message) };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthErrorToPortuguese(err.message)
          : "Não foi possível encerrar a sessão.",
    };
  }
}
