import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./lib/supabase/config";

const protectedPrefixes = [
  "/dashboard",
  "/apply",
  "/loans",
  "/my-loans",
  "/repay",
  "/savings",
  "/statements",
  "/profile",
  "/support",
  "/kyc",
  "/admin",
];

function getSafeNextPath(value: string | null, origin: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  const url = new URL(value, origin);
  if (url.origin !== origin) return "/dashboard";
  return `${url.pathname}${url.search}`;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabasePublicConfig();
  const supabase = createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getUser();
  const isProtected = protectedPrefixes.some((prefix) =>
    request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`),
  );

  if (!data.user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (data.user && request.nextUrl.pathname === "/login") {
    const destination = getSafeNextPath(request.nextUrl.searchParams.get("next"), request.nextUrl.origin);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  if (data.user && request.nextUrl.pathname.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profile?.role !== "admin" && profile?.role !== "loan_officer") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/apply/:path*",
    "/loans/:path*",
    "/my-loans/:path*",
    "/repay/:path*",
    "/savings/:path*",
    "/statements/:path*",
    "/profile/:path*",
    "/support/:path*",
    "/kyc/:path*",
    "/admin/:path*",
    "/login",
  ],
};
