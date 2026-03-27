import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "@/app/api/auth/verify-otp/route";
import { AuthService } from "@/services/auth.service";
import { NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS, REFRESH_COOKIE_NAME, REFRESH_COOKIE_OPTIONS } from "@/lib/auth";

vi.mock("@/services/auth.service", () => ({
  AuthService: {
    verifyOtp: vi.fn(),
  },
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: vi.fn((data, options) => ({
      data,
      status: options?.status || 200,
    })),
  },
}));

const mockCookieSet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    set: mockCookieSet,
  })),
}));

describe("POST /api/auth/verify-otp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 400 if validation fails", async () => {
    const request = new Request("http://localhost/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email: "invalid-email", otp: "123456" }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Validation failed" }),
      expect.objectContaining({ status: StatusCodes.BAD_REQUEST })
    );
  });

  it("should return success and set both access and refresh token cookies when OTP is verified", async () => {
    const email = "test@example.com";
    const otp = "123456";
    const accessToken = "mock-access-token";
    const refreshToken = "mock-refresh-token";
    const mockServiceResult = {
      success: true,
      data: {
        user: { id: "1", email, name: "Test" },
        session: { access_token: accessToken, refresh_token: refreshToken },
      },
      status: StatusCodes.OK,
    };

    vi.mocked(AuthService.verifyOtp).mockResolvedValue(mockServiceResult);

    const request = new Request("http://localhost/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });

    const response = await POST(request);

    expect(AuthService.verifyOtp).toHaveBeenCalledWith(email, otp);
    // ตรวจว่า access_token ถูก set
    expect(mockCookieSet).toHaveBeenCalledWith(AUTH_COOKIE_NAME, accessToken, AUTH_COOKIE_OPTIONS);
    // ตรวจว่า refresh_token ถูก set ด้วย
    expect(mockCookieSet).toHaveBeenCalledWith(REFRESH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    expect(response.status).toBe(StatusCodes.OK);
    expect(NextResponse.json).toHaveBeenCalledWith(
      mockServiceResult.data,
      expect.objectContaining({ status: StatusCodes.OK })
    );
  });

  it("should set only access token cookie when session has no refresh_token", async () => {
    const email = "test@example.com";
    const otp = "123456";
    const accessToken = "mock-access-token";
    const mockServiceResult = {
      success: true,
      data: {
        user: { id: "1", email, name: "Test" },
        session: { access_token: accessToken, refresh_token: undefined },
      },
      status: StatusCodes.OK,
    };

    vi.mocked(AuthService.verifyOtp).mockResolvedValue(mockServiceResult);

    const request = new Request("http://localhost/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });

    await POST(request);

    expect(mockCookieSet).toHaveBeenCalledTimes(1);
    expect(mockCookieSet).toHaveBeenCalledWith(AUTH_COOKIE_NAME, accessToken, AUTH_COOKIE_OPTIONS);
  });

  it("should return error from service when verification fails", async () => {
    const email = "test@example.com";
    const otp = "123456";
    const mockServiceResult = {
      success: false,
      error: "Invalid OTP",
      status: StatusCodes.UNAUTHORIZED,
    };

    vi.mocked(AuthService.verifyOtp).mockResolvedValue(mockServiceResult);

    const request = new Request("http://localhost/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Invalid OTP" }),
      expect.objectContaining({ status: StatusCodes.UNAUTHORIZED })
    );
  });

  it("should return 500 when an unexpected error occurs", async () => {
    const email = "test@example.com";
    const otp = "123456";
    vi.mocked(AuthService.verifyOtp).mockRejectedValue(new Error("Unexpected"));

    const request = new Request("http://localhost/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Internal server error" }),
      expect.objectContaining({ status: StatusCodes.INTERNAL_SERVER_ERROR })
    );
  });
});
