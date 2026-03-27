import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_OPTIONS,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_OPTIONS,
} from "./lib/auth";

const AUTH_PAGES = [
  "/login",
  "/sign-in",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
];

const PUBLIC_PAGES = ["/"];

const PUBLIC_API_ROUTES = ["/api/auth/sign-in", "/api/auth/verify-otp"];

function isAuthPage(pathname: string) {
  return AUTH_PAGES.some((page) => pathname.startsWith(page));
}

function isPublicPage(pathname: string) {
  return PUBLIC_PAGES.includes(pathname);
}

function isPublicApiRoute(pathname: string) {
  return PUBLIC_API_ROUTES.some((route) => pathname.startsWith(route));
}

function createSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.SUPABASE_ANON_KEY ??
      "",
    { auth: { persistSession: false } },
  );
}

async function tryRefreshSession(
  refreshToken: string,
  response: NextResponse,
): Promise<boolean> {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: refreshToken,
  });

  if (error || !data.session) return false;

  response.cookies.set(
    AUTH_COOKIE_NAME,
    data.session.access_token,
    AUTH_COOKIE_OPTIONS,
  );
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    data.session.refresh_token,
    REFRESH_COOKIE_OPTIONS,
  );
  return true;
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(AUTH_COOKIE_NAME);
  response.cookies.delete(REFRESH_COOKIE_NAME);
  response.cookies.delete("sb-access-token");
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const supabase = createSupabaseClient();

  const token =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ??
    request.cookies.get("sb-access-token")?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  if (pathname.startsWith("/api/")) {
    if (isPublicApiRoute(pathname)) return NextResponse.next();

    if (!token) {
      if (refreshToken) {
        const response = NextResponse.next();
        const refreshed = await tryRefreshSession(refreshToken, response);
        if (refreshed) return response;
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) {
      if (refreshToken) {
        const response = NextResponse.next();
        const refreshed = await tryRefreshSession(refreshToken, response);
        if (refreshed) return response;
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.next();
  }

  if (!token) {
    if (refreshToken) {
      const destination =
        isAuthPage(pathname) || isPublicPage(pathname)
          ? NextResponse.next()
          : NextResponse.redirect(new URL("/sign-in", request.url));

      if (!isAuthPage(pathname) && !isPublicPage(pathname)) {
        const refreshResponse = NextResponse.redirect(
          new URL(pathname, request.url),
        );
        const refreshed = await tryRefreshSession(
          refreshToken,
          refreshResponse,
        );
        if (refreshed) return refreshResponse;
      }

      return destination;
    }

    if (isAuthPage(pathname) || isPublicPage(pathname))
      return NextResponse.next();
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    if (refreshToken) {
      const refreshResponse = NextResponse.redirect(
        new URL(pathname, request.url),
      );
      const refreshed = await tryRefreshSession(refreshToken, refreshResponse);
      if (refreshed) return refreshResponse;
    }

    const response =
      isAuthPage(pathname) || isPublicPage(pathname)
        ? NextResponse.next()
        : NextResponse.redirect(new URL("/sign-in", request.url));

    clearAuthCookies(response);
    return response;
  }

  if (isAuthPage(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)).*)",
  ],
};
