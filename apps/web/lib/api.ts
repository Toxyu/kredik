import { API_BASE } from "./config";
import { createSupabaseBrowserClient } from "./supabase/client";
import { ApiError } from "./api-error";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    if (!API_BASE) {
      throw new Error("The API service is not configured. Contact support.");
    }

    const supabase = createSupabaseBrowserClient();
    const { data: auth, error: authError } = await supabase.auth.getSession();
    if (authError) throw new Error("Unable to read your sign-in session. Please sign in again.");
    if (!auth.session) throw new ApiError("Please sign in to continue.", 401);

    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    headers.set("Authorization", `Bearer ${auth.session.access_token}`);

    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "omit",
      headers,
    });
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      if (!response.ok) throw new ApiError(`The service returned HTTP ${response.status}.`, response.status);
      throw new Error("The service returned an invalid response.");
    }
    const payload = (await response.json()) as Record<string, unknown> & Partial<T>;
    if (!response.ok) {
      const rawMessage = payload.message;
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(" ")
        : typeof rawMessage === "string"
          ? rawMessage
          : undefined;
      if (response.status === 401) throw new ApiError("Please sign in to continue.", response.status);
      if (response.status === 403) throw new ApiError("You are not authorized for this action.", response.status);
      if (response.status >= 500) throw new ApiError("The service is temporarily unavailable.", response.status);
      throw new ApiError(message || "We could not complete your request.", response.status);
    }
    return payload as T;
  } catch (reason) {
    if (reason instanceof Error && !/fetch|network/i.test(reason.message)) return Promise.reject(reason);
    throw new Error("Unable to reach the service. Please try again.");
  }
}
