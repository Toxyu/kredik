"use client";

import { createSupabaseBrowserClient } from "./supabase/client";

const PENDING_SIGNUP_EMAIL = "kredik_pending_signup_email";

function authCallbackUrl(next: string) {
  const callback = new URL("/auth/callback", window.location.origin);
  callback.searchParams.set("next", next);
  return callback.toString();
}

export async function signIn(email: string, password: string) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      window.sessionStorage.setItem(PENDING_SIGNUP_EMAIL, email.trim());
      throw new Error("Email not confirmed");
    }
    if (error.status === 429) {
      throw new Error("Account temporarily locked due to too many attempts");
    }
    throw new Error("Invalid email or password");
  }
  if (!data.session) throw new Error("Login failed, try again.");
  window.sessionStorage.removeItem(PENDING_SIGNUP_EMAIL);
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
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: authCallbackUrl("/dashboard"),
      data: {
        full_name: input.fullName,
        phone: input.phone,
        consent_accepted: input.consent,
      },
    },
  });
  if (error) {
    if (error.status === 429) throw new Error("Too many registration attempts. Please wait and try again.");
    if (error.message.toLowerCase().includes("password")) {
      throw new Error("Choose a password with at least 12 characters, including uppercase, lowercase, a number, and a symbol.");
    }
    throw new Error("We couldn’t create your account. Check your details and try again.");
  }
  if (data.session) {
    window.sessionStorage.removeItem(PENDING_SIGNUP_EMAIL);
  } else {
    window.sessionStorage.setItem(PENDING_SIGNUP_EMAIL, input.email.trim());
  }
  return data;
}

export async function resendSignupEmail(email: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: authCallbackUrl("/dashboard") },
  });
  if (error) throw new Error(error.message);
}

export async function requestPasswordReset(email: string) {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: authCallbackUrl("/reset-password"),
  });
  if (error) throw new Error("Unable to request a password reset. Please try again later.");
}

export async function updatePassword(password: string) {
  if (
    password.length < 12 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error("Choose a password with at least 12 characters, including uppercase, lowercase, a number, and a symbol.");
  }
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error("Unable to update your password. The reset link may have expired.");
}

export async function signOut() {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Unable to sign out. Please try again.");
  window.sessionStorage.removeItem(PENDING_SIGNUP_EMAIL);
  return { success: true };
}
