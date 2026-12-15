"use client";

import { createSupabaseBrowserClient } from "./supabase/client";

export async function signIn(email: string, password: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      throw new Error("Email not confirmed");
    }
    if (error.status === 429) {
      throw new Error("Account temporarily locked due to too many attempts");
    }
    throw new Error("Invalid email or password");
  }
  return data;
}

export async function signUp(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  consent: boolean;
}) {
  if (!input.consent) throw new Error("Consent is required");
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        phone: input.phone,
        consent_accepted_at: new Date().toISOString(),
      },
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOut() {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Unable to sign out. Please try again.");
  return { success: true };
}
