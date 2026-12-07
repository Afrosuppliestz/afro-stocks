"use server";

import { createClient } from "@/lib/supabaseServer";
import { redirect, unstable_rethrow } from "next/navigation";

export async function completePasswordReset(prevState, formData) {
  try {
    const password = formData.get("password");
    const confirmPassword = formData.get("confirm_password");

    if (!password || password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }
    if (password !== confirmPassword) {
      return { error: "Passwords don't match." };
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
  } catch (err) {
    unstable_rethrow(err);
    return { error: "Something went wrong - try requesting a new reset link." };
  }
  redirect("/");
}
