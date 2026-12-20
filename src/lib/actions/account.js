"use server";

import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireProfile } from "../auth";
import { friendlyError, friendlyDbError } from "./shared";

export async function updatePassword(prevState, formData) {
  try {
    await requireProfile();
    const supabase = await createClient();

    const password = formData.get("password");
    const confirmPassword = formData.get("confirm_password");

    if (!password || password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }
    if (password !== confirmPassword) {
      return { error: "Those two passwords don't match." };
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: friendlyDbError(error) };

    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updateNotificationEmail(prevState, formData) {
  try {
    await requireProfile();
    const supabase = await createClient();

    const email = (formData.get("notification_email") || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Enter a valid email address." };
    }

    // Uses a narrow database function rather than a direct table update, so
    // a user can only ever change their own notification email - not their
    // role, username, or active status.
    const { error } = await supabase.rpc("update_own_notification_email", {
      new_email: email || null,
    });

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/account");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
