import { createClient } from "./supabaseServer";
import { redirect } from "next/navigation";

// Turns a plain username into the synthetic email Supabase Auth needs.
export function usernameToEmail(username) {
  const domain = process.env.AUTH_EMAIL_DOMAIN || "afrostocks.local";
  return `${username.trim().toLowerCase()}@${domain}`;
}

export async function getSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return profile;
}

export async function requireProfile() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  return profile;
}

export function canEdit(profile) {
  return profile && ["admin", "manager", "stock_editor"].includes(profile.role);
}

export function isAdmin(profile) {
  return profile && profile.role === "admin";
}

// Managers sit between stock_editor and admin: everything a stock editor
// can do, plus deciding approval requests - but not admin-only things like
// managing users, warehouses, or categories.
export function canApprove(profile) {
  return profile && (profile.role === "admin" || profile.role === "manager");
}
