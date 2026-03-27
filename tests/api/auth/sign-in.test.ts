import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "@/app/api/auth/sign-in/route";
import { AuthService } from "@/services/auth.service";
import { NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";

vi.mock("@/services/auth.service", () => ({
  AuthService: {
    signInWithOtp: vi.fn(),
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

describe("POST /api/auth/sign-in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 400 if validation fails", async () => {
    const request = new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      body: JSON.stringify({ email: "invalid-email" }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Validation failed" }),
      expect.objectContaining({ status: StatusCodes.BAD_REQUEST })
    );
  });

  it("should return success when OTP is sent", async () => {
    const email = "test@example.com";
    const mockServiceResult = {
      success: true,
      data: { message: "OTP sent successfully" },
      status: StatusCodes.OK,
    };

    vi.mocked(AuthService.signInWithOtp).mockResolvedValue(mockServiceResult);

    const request = new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    const response = await POST(request);

    expect(AuthService.signInWithOtp).toHaveBeenCalledWith(email);
    expect(response.status).toBe(StatusCodes.OK);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "OTP sent successfully" }),
      expect.objectContaining({ status: StatusCodes.OK })
    );
  });

  it("should return error from service when it fails", async () => {
    const email = "test@example.com";
    const mockServiceResult = {
      success: false,
      error: "Service error",
      status: StatusCodes.INTERNAL_SERVER_ERROR,
    };

    vi.mocked(AuthService.signInWithOtp).mockResolvedValue(mockServiceResult);

    const request = new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Service error" }),
      expect.objectContaining({ status: StatusCodes.INTERNAL_SERVER_ERROR })
    );
  });

  it("should return 500 when an unexpected error occurs", async () => {
    const email = "test@example.com";
    vi.mocked(AuthService.signInWithOtp).mockRejectedValue(new Error("Unexpected"));

    const request = new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    const response = await POST(request);

    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Internal server error" }),
      expect.objectContaining({ status: StatusCodes.INTERNAL_SERVER_ERROR })
    );
  });
});
