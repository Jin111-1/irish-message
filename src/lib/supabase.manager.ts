import { supabase } from "./supabase";

export class SupabaseManager {

  static async sendOtp(email: string) {
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data };
  }

  static async verifyOtp(email: string, token: string) {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data };
  }
}
