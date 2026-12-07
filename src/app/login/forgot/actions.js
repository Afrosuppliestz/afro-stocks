"use server";

import { createAdminClient } from "@/lib/supabaseAdmin";
import { sendPasswordResetEmail } from "@/lib/email";
import { unstable_rethrow } from "next/navigation";

// Always the same response regardless of whether the email matched an admin
// account - this is an admin-only feature, and we don't want this form to
// reveal which emails exist or which accounts are admins.
const GENERIC_MESSAGE = "If an admin account is associated with that email, a password reset link has been sent.";

export async function requestPasswordReset(prevState, formData) {
  try {
    const email = (formData.get("email") || "").toString().trim().toLowerCase();
    if (!email) return { ok: true, message: GENERIC_MESSAGE };

    const supabaseAdmin = createAdminClient();
    const { data: profile, error: lookupError } = await supabaseAdmin
      .from("profiles")
      .select("id, username, display_name, role, active")
      .ilike("notification_email", email)
      .maybeSingle();

    if (lookupError) {
      console.error("requestPasswordReset profile lookup failed:", lookupError);
    } else if (profile && profile.role === "admin" && profile.active) {
      const authDomain = process.env.AUTH_EMAIL_DOMAIN || "afrostocks.local";
      const authEmail = `${profile.username}@${authDomain}`;
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://stocks.afro.co.tz";

      const { data: linkData, error } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: authEmail,
        options: { redirectTo: `${baseUrl}/auth/confirm` },
      });

      if (error) {
        console.error("generateLink failed:", error);
      } else if (linkData?.properties?.action_link) {
        await sendPasswordResetEmail({
          to: email,
          displayName: profile.display_name,
          resetLink: linkData.properties.action_link,
        });
      }
    }

    return { ok: true, message: GENERIC_MESSAGE };
  } catch (err) {
    unstable_rethrow(err);
    console.error("requestPasswordReset failed:", err);
    return { ok: true, message: GENERIC_MESSAGE };
  }
}
