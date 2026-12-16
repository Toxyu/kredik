import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

function getSafeNextPath(value: string | null) {
  if (!value) return "/dashboard";
  const url = new URL(value, "https://kredik.invalid");
  if (url.origin !== "https://kredik.invalid") return "/dashboard";
  return `${url.pathname}${url.search}`;
}

export async function GET(request: NextRequest) {
  const { url, key } = getSupabasePublicConfig();
  const nextPath = getSafeNextPath(request.nextUrl.searchParams.get("next"));
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const code = request.nextUrl.searchParams.get("code");
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : { error: new Error("Missing authorization code") };
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = error ? "/login" : nextPath.split("?")[0];
  redirectUrl.search = error ? "?error=confirmation" : nextPath.includes("?") ? `?${nextPath.split("?")[1]}` : "";

  const redirectResponse = NextResponse.redirect(redirectUrl);
  for (const cookie of response.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  return redirectResponse;
}
