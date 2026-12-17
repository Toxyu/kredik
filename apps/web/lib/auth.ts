"use client";
import { createClient } from "./supabase-client";

/** Supabase Auth is the only browser session authority. */
export async function signOut() {
  const { error } = await createClient().auth.signOut({ scope: "local" });
  if (error) throw new Error("Your session could not be cleared. Please retry sign out.");
}
