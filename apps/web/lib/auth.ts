"use client";

import { createClient } from "./supabase-client";

export function signOut() {
  return createClient().auth.signOut();
}
