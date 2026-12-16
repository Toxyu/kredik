"use client";

import { api } from "./api";

export interface SessionUser {
  id: string;
  email: string;
  role: "BORROWER" | "LOAN_OFFICER" | "ADMIN" | "SUPER_ADMIN";
}

export function signIn(email: string, password: string) {
  return api<{ user: SessionUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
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
  return api<{ confirmationRequired: boolean; message: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function signOut() {
  return api<{ success: boolean }>("/auth/logout", { method: "POST" });
}
