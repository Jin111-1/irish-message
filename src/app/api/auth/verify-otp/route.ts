import { NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import { cookies } from "next/headers";
import { AuthService } from "@/services/auth.service";
import { verifyOtpSchema } from "@/lib/validations/auth";

import { AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = verifyOtpSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.format() },
        { status: StatusCodes.BAD_REQUEST }
      );
    }

    const serviceResult = await AuthService.verifyOtp(result.data.email, result.data.otp);

    if (!serviceResult.success) {
      return NextResponse.json(
        { error: serviceResult.error },
        { status: serviceResult.status }
      );
    }

    if (serviceResult.success && serviceResult.data?.session?.access_token) {
      (await cookies()).set(
        AUTH_COOKIE_NAME,
        serviceResult.data.session.access_token,
        AUTH_COOKIE_OPTIONS
      );
    }

    return NextResponse.json(
      serviceResult.success ? serviceResult.data : { error: serviceResult.error },
      { status: serviceResult.status }
    );
  } catch (error) {
    console.error("Verify-OTP error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: StatusCodes.INTERNAL_SERVER_ERROR }
    );
  }
}
