const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const API_TIMEOUT_MS = 10_000;

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error("The KREDIK API is not configured for this deployment.");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  if (typeof window !== "undefined") {
    const { createSupabaseBrowserClient } = await import("./supabase");
    const { data, error } = await createSupabaseBrowserClient().auth.getSession();
    if (error) throw new Error("Your secure session could not be checked. Please sign in again.");
    if (data.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const externalSignal = init.signal;
  const abortFromCaller = () => controller.abort();
  externalSignal?.addEventListener("abort", abortFromCaller, { once: true });
  try {
    const response = await fetch(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init, headers, signal: controller.signal, credentials: "omit", cache: "no-store",
    });
    const payload = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    if (!response.ok) {
      const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
      if (response.status === 401) throw new Error(message || "Your secure session was not accepted. Sign in again.");
      if (response.status === 403) throw new Error(message || "You do not have permission to view this information.");
      throw new Error(message || `The service returned an error (${response.status}).`);
    }
    return payload as T;
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === "AbortError") throw new Error("The account service is taking longer than expected. Please retry.");
    if (reason instanceof TypeError) throw new Error("KREDIK could not reach the account service. Please check the connection and retry.");
    throw reason;
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromCaller);
  }
}
