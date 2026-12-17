"use client";

import { api } from "./api";
import { createSupabaseBrowserClient } from "./supabase";

export interface SessionUser {
  id: string;
  email: string;
  role: "BORROWER" | "LOAN_OFFICER" | "ADMIN" | "SUPER_ADMIN";
}

/** Supabase Auth is the only browser session authority. The API receives its bearer token. */
export async function signIn(email: string, password: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.session || !data.user) {
    throw new Error(error?.message || "Email or password is incorrect.");
  }

  try {
    const profile = await api<{
      id: string;
      email: string;
      role: SessionUser["role"];
      accountStatus: string;
    }>("/users/me");
    if (profile.accountStatus !== "ACTIVE") throw new Error("This account is unavailable.");
    return { user: { id: profile.id, email: profile.email, role: profile.role } satisfies SessionUser };
  } catch (reason) {
    await supabase.auth.signOut({ scope: "local" });
    throw reason;
  }
}

export function signUp(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  consent: boolean;
}) {
  // The API creates the Auth user and its linked legacy application profile atomically
  // from the application's perspective; the database trigger creates public.profiles.
  return api<{ confirmationRequired: boolean; message: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function signOut() {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });
  // Expire legacy API cookies left by earlier builds. The API no longer accepts cookies
  // as authentication, so a failed cross-origin cookie clear cannot restore a session.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    await fetch(`${apiUrl}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    }).catch(() => undefined);
  }
  if (error) throw new Error("Your session could not be cleared. Please retry sign out.");
}
