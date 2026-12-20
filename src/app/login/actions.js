"use server";

import { createClient } from "@/lib/supabaseServer";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { usernameToEmail } from "@/lib/auth";
import { redirect } from "next/navigation";

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function login(prevState, formData) {
  const username = (formData.get("username") || "").toString().trim().toLowerCase();
  const password = formData.get("password");

  if (!username || !password) {
    return { error: "Enter a username and password." };
  }

  // Looked up via the admin client (bypasses RLS) since this runs before
  // the visitor is authenticated - the anon client couldn't read or update
  // this row yet.
  const supabaseAdmin = createAdminClient();
  const { data: targetProfile } = await supabaseAdmin
    .from("profiles")
    .select("id, failed_login_attempts, locked_until")
    .eq("username", username)
    .maybeSingle();

  if (targetProfile?.locked_until && new Date(targetProfile.locked_until) > new Date()) {
    const minutesLeft = Math.ceil((new Date(targetProfile.locked_until) - new Date()) / 60000);
    return { error: `Too many failed attempts. Try again in ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"}.` };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });

  if (error) {
    if (targetProfile) {
      const nextAttempts = (targetProfile.failed_login_attempts || 0) + 1;
      const update = { failed_login_attempts: nextAttempts };
      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        update.locked_until = new Date(Date.now() + LOCKOUT_MINUTES * 60000).toISOString();
      }
      await supabaseAdmin.from("profiles").update(update).eq("id", targetProfile.id);
    }
    // Same message whether the username doesn't exist or the password was
    // wrong, so this can't be used to discover which usernames are real.
    return { error: "That username or password didn't match." };
  }

  // Belt-and-braces: deactivated accounts are also banned at the auth
  // level, but double-check the profile flag too, in case that ever
  // didn't apply for some reason.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("active")
      .eq("id", user.id)
      .single();

    if (profile && !profile.active) {
      await supabase.auth.signOut();
      return { error: "This account has been deactivated. Contact an admin." };
    }

    await supabaseAdmin.from("profiles").update({ failed_login_attempts: 0, locked_until: null }).eq("id", user.id);
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
