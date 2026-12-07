"use server";

import { createClient } from "@/lib/supabaseServer";
import { usernameToEmail } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function login(prevState, formData) {
  const username = formData.get("username");
  const password = formData.get("password");

  if (!username || !password) {
    return { error: "Enter a username and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });

  if (error) {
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
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
