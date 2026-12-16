import { ApiError } from "./api-error";
import { API_BASE } from "./config";
import { createSupabaseServerClient } from "./supabase/server";

export async function apiServer<T>(path: string): Promise<T> {
  if (!API_BASE) throw new Error("The API service is not configured.");

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw new Error("Unable to verify your sign-in session.");
  if (!userData.user) throw new ApiError("Please sign in to continue.", 401);

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error("Unable to read your sign-in session.");
  if (!sessionData.session) throw new ApiError("Please sign in to continue.", 401);

  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
    cache: "no-store",
  });
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new ApiError(`The service returned HTTP ${response.status}.`, response.status);
  }

  const payload = (await response.json()) as Record<string, unknown> & T;
  if (!response.ok) {
    const rawMessage = payload.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(" ")
      : typeof rawMessage === "string"
        ? rawMessage
        : "The service could not complete your request.";
    throw new ApiError(message, response.status);
  }
  return payload;
}
