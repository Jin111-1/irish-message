import { StatusCodes } from "http-status-codes";
import { SupabaseManager } from "../lib/supabase.manager";
import { AuthRepository } from "../repositories/auth.repository";
import { supabase } from "@/lib/supabase";
import { db } from "@/lib/db";

export class AuthService {

  static async signInWithOtp(email: string) {
    const result = await SupabaseManager.sendOtp(email);

    if (!result.success) {
      return {
        success: false,
        error: result.error,
        status: StatusCodes.INTERNAL_SERVER_ERROR,
      };
    }

    return {
      success: true,
      data: { message: "OTP sent successfully" },
      status: StatusCodes.OK,
    };
  }

  static async verifyOtp(email: string, otp: string) {
    const verifyResult = await SupabaseManager.verifyOtp(email, otp);

    if (!verifyResult.success || !verifyResult.data?.user) {
      return {
        success: false,
        error: verifyResult.error || "Invalid OTP",
        status: StatusCodes.UNAUTHORIZED,
      };
    }

    const { user: supabaseUser } = verifyResult.data;

    let internalUser = await AuthRepository.findUserByEmail(email);

    if (!internalUser) {
      internalUser = await AuthRepository.createUser({
        email,
        name: supabaseUser.user_metadata?.name || null,
      });
    }

    return {
      success: true,
      data: {
        user: {
          id: internalUser.id,
          email: internalUser.email,
          name: internalUser.name,
        },
        session: verifyResult.data.session,
      },
      status: StatusCodes.OK,
    };
  }

  static async getMe(token: string) {
    try {
      const { data: { user: supabaseUser }, error } = await supabase.auth.getUser(token);

      if (error || !supabaseUser || !supabaseUser.email) {
        return {
          success: false,
          error: error?.message || "Invalid token",
          status: StatusCodes.UNAUTHORIZED,
        };
      }

      const user = await db.user.findUnique({
        where: { email: supabaseUser.email },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      if (!user) {
        return {
          success: false,
          error: "User not found",
          status: StatusCodes.NOT_FOUND,
        };
      }

      return {
        success: true,
        data: user,
        status: StatusCodes.OK,
      };
    } catch (error) {
      console.error("GetMe service error:", error);
      return {
        success: false,
        error: "Internal server error",
        status: StatusCodes.INTERNAL_SERVER_ERROR,
      };
    }
  }

  static async signOut() {
    try {
      await supabase.auth.signOut();
      return { success: true, status: StatusCodes.OK };
    } catch (error) {
      console.error("SignOut service error:", error);
      return { success: false, error: "Sign out failed", status: StatusCodes.INTERNAL_SERVER_ERROR };
    }
  }
}
