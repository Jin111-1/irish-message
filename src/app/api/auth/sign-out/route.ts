import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthService } from "@/services/auth.service";
import { AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS, REFRESH_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    if (token) {
      await AuthService.signOut();
    }
  } catch (error) {
    console.error("Sign-out API error:", error);
  }

  const response = NextResponse.json(
    { message: "Logged out successfully" },
    { status: 200 }
  );

  (await cookies()).delete({
    name: AUTH_COOKIE_NAME,
    path: AUTH_COOKIE_OPTIONS.path,
  });
  (await cookies()).delete({
    name: REFRESH_COOKIE_NAME,
    path: AUTH_COOKIE_OPTIONS.path,
  });

  return response;
}
