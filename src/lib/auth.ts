export const AUTH_COOKIE_NAME = "token";
export const REFRESH_COOKIE_NAME = "refresh_token";

// access_token: อายุ 1 ชั่วโมง (Supabase default)
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60, // 1 hour
  path: "/",
};

// refresh_token: อายุ 7 วัน
export const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 7, // 7 days
  path: "/",
};
