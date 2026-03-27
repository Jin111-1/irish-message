import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "@/app/api/auth/sign-out/route";
import { AuthService } from "@/services/auth.service";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS, REFRESH_COOKIE_NAME } from "@/lib/auth";

vi.mock("@/services/auth.service", () => ({
  AuthService: {
    signOut: vi.fn(),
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
const mockCookieDelete = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockCookieGet,
    delete: mockCookieDelete,
  })),
}));

describe("POST /api/auth/sign-out", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should call AuthService.signOut if token exists", async () => {
    mockCookieGet.mockReturnValue({ value: "mock-token" });

    const response = await POST();

    expect(AuthService.signOut).toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Logged out successfully" }),
      expect.objectContaining({ status: 200 })
    );
  });

  it("should delete both access token and refresh token cookies on sign-out", async () => {
    mockCookieGet.mockReturnValue({ value: "mock-token" });

    await POST();

    expect(mockCookieDelete).toHaveBeenCalledWith({
      name: AUTH_COOKIE_NAME,
      path: AUTH_COOKIE_OPTIONS.path,
    });
    expect(mockCookieDelete).toHaveBeenCalledWith({
      name: REFRESH_COOKIE_NAME,
      path: AUTH_COOKIE_OPTIONS.path,
    });
    expect(mockCookieDelete).toHaveBeenCalledTimes(2);
  });

  it("should not call AuthService.signOut if token does not exist", async () => {
    mockCookieGet.mockReturnValue(undefined);

    const response = await POST();

    expect(AuthService.signOut).not.toHaveBeenCalled();
    expect(mockCookieDelete).toHaveBeenCalledTimes(2);
    expect(response.status).toBe(200);
  });

  it("should handle error during signOut but still delete cookies", async () => {
    mockCookieGet.mockReturnValue({ value: "mock-token" });
    vi.mocked(AuthService.signOut).mockRejectedValue(new Error("SignOut failed"));

    const response = await POST();

    expect(mockCookieDelete).toHaveBeenCalledTimes(2);
    expect(response.status).toBe(200);
  });
});
