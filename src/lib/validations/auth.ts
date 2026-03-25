import { z } from "zod";

export const verifyOtpSchema = z.object({
  email: z.string().email("Invalid email format"),
  otp: z.string().min(6, "OTP must be at least 6 digits").max(8, "OTP must not exceed 8 digits"),
});

export const signInSchema = z.object({
  email: z.string().email("Invalid email format"),
});
