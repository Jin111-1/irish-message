import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthService } from "@/services/auth.service";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  try {
    const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const serviceResult = await AuthService.getMe(token);

    return NextResponse.json(
      { user: serviceResult.data, error: serviceResult.error },
      { status: serviceResult.status }
    );
  } catch (error) {
    console.error("Me API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
