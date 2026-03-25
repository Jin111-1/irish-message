import { NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import { AuthService } from "@/services/auth.service";
import { signInSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = signInSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.format() },
        { status: StatusCodes.BAD_REQUEST }
      );
    }

    const serviceResult = await AuthService.signInWithOtp(result.data.email);

    return NextResponse.json(
      { message: serviceResult.data?.message, error: serviceResult.error },
      { status: serviceResult.status }
    );
  } catch (error) {
    console.error("Sign-in error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: StatusCodes.INTERNAL_SERVER_ERROR }
    );
  }
}
