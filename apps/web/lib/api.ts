const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:4000/api" : "");
const API_TIMEOUT_MS = 1800;

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) throw new Error("The KREDIK API is not configured for this environment.");

  let authorization: string | undefined;
  if (typeof window !== "undefined") {
    const { createSupabaseBrowserClient } = await import("./supabase");
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error("Your secure session could not be checked. Please sign in again.");
    authorization = data.session?.access_token
      ? `Bearer ${data.session.access_token}`
      : undefined;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const externalSignal = init?.signal;
  const abortFromCaller = () => controller.abort();
  externalSignal?.addEventListener("abort", abortFromCaller, { once: true });

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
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
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === "AbortError") {
      throw new Error("The account request exceeded 1.8 seconds. Check your connection and retry.");
    }
    throw reason;
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromCaller);
  }
}
