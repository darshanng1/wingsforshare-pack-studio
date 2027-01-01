/**
 * Minimal zero-dependency Supabase PostgREST helper (server-side only).
 * Activates automatically once NEXT_PUBLIC_SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY are set in Vercel Environment Variables.
 */
export function getSupabaseServerConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

export async function supabaseRest<T>(
  path: string,
  init: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    prefer?: string;
  } = {},
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) {
    return {
      ok: false,
      status: 503,
      error: "Cloud database is not connected yet. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.",
    };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path.replace(/^\/+/, "")}`, {
      method: init.method ?? "GET",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        "Content-Type": "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: txt || `Supabase HTTP ${res.status}` };
    }

    const text = await res.text();
    const data = (text ? JSON.parse(text) : null) as T;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : "Supabase request failed.",
    };
  }
}
