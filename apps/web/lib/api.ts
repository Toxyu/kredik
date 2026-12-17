const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) throw new Error("NEXT_PUBLIC_API_URL is not configured.");

  let authorization: string | undefined;
  if (typeof window !== "undefined") {
    try {
      const { createSupabaseBrowserClient } = await import("./supabase");
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase.auth.getSession();
      authorization = data.session?.access_token ? `Bearer ${data.session.access_token}` : undefined;
    } catch {
      authorization = undefined;
    }
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "KREDIK",
      ...(authorization ? { Authorization: authorization } : {}),
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as { message?: string | string[] };
  if (!response.ok) {
    const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
    throw new Error(message || `Request failed (${response.status}).`);
  }
  return payload as T;
}
