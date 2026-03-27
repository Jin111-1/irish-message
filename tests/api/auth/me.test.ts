import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/api/auth/me/route";
import { AuthService } from "@/services/auth.service";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { StatusCodes } from "http-status-codes";

vi.mock("@/services/auth.service", () => ({
  AuthService: {
    getMe: vi.fn(),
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

const mockCookieGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockCookieGet,
  })),
}));

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 401 if no token is present", async () => {
    mockCookieGet.mockReturnValue(undefined);

    const response = await GET();

    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Unauthorized" }),
      expect.objectContaining({ status: StatusCodes.UNAUTHORIZED })
    );
  });

  it("should return user data when token is valid", async () => {
    const token = "valid-token";
    const mockUser = { id: "1", email: "test@example.com", name: "Test" };
    mockCookieGet.mockReturnValue({ value: token });

    vi.mocked(AuthService.getMe).mockResolvedValue({
      success: true,
      data: mockUser,
      status: StatusCodes.OK,
    });

    const response = await GET();

    expect(AuthService.getMe).toHaveBeenCalledWith(token);
    expect(response.status).toBe(StatusCodes.OK);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ user: mockUser }),
      expect.objectContaining({ status: StatusCodes.OK })
    );
  });

  it("should return error when service fails", async () => {
    const token = "some-token";
    mockCookieGet.mockReturnValue({ value: token });

    vi.mocked(AuthService.getMe).mockResolvedValue({
      success: false,
      error: "User not found",
      status: StatusCodes.NOT_FOUND,
    });

    const response = await GET();

    expect(response.status).toBe(StatusCodes.NOT_FOUND);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "User not found" }),
      expect.objectContaining({ status: StatusCodes.NOT_FOUND })
    );
  });

  it("should return 500 when an unexpected error occurs", async () => {
    mockCookieGet.mockReturnValue({ value: "token" });
    vi.mocked(AuthService.getMe).mockRejectedValue(new Error("Unexpected"));

    const response = await GET();

    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Internal server error" }),
      expect.objectContaining({ status: StatusCodes.INTERNAL_SERVER_ERROR })
    );
  });
});
