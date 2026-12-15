import { API_BASE } from "./config";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "KREDIK",
        ...init?.headers,
      },
    });
    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown> & Partial<T>;
    if (!response.ok) {
      const rawMessage = payload.message;
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(" ")
        : typeof rawMessage === "string"
          ? rawMessage
          : undefined;
      if (response.status === 401) throw new Error("Please sign in to continue.");
      if (response.status === 403) throw new Error("You are not authorized for this action.");
      if (response.status >= 500) throw new Error("The service is temporarily unavailable.");
      throw new Error(message || "We could not complete your request.");
    }
    return payload as T;
  } catch (reason) {
    if (reason instanceof Error && !/fetch|network/i.test(reason.message)) return Promise.reject(reason);
    throw new Error("Unable to reach the service. Please try again.");
  }
}
