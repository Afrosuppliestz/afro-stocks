"use server";

import { createClient } from "../supabaseServer";
import { createAdminClient } from "../supabaseAdmin";
import { usernameToEmail } from "../auth";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireAdmin, friendlyError, friendlyDbError, slugify } from "./shared";

const VALID_ROLES = ["admin", "manager", "stock_editor", "viewer"];

export async function createUserAccount(prevState, formData) {
  try {
    const admin = await requireAdmin();
    const supabase = await createClient();

    const displayName = (formData.get("display_name") || "").trim();
    const role = formData.get("role");
    const password = formData.get("password");
    const needsApproval = formData.get("needs_approval") === "on";

    if (!displayName || !password) {
      return { error: "Fill in a name and password." };
    }
    if (!VALID_ROLES.includes(role)) {
      return { error: "Choose a valid role." };
    }
    if (password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }

    const baseUsername = slugify(displayName);
    if (!baseUsername) return { error: "That name needs at least one letter or number." };

    // The login username is derived automatically from the name - nobody
    // needs to think about it. If it's already taken, quietly disambiguate
    // (anwar, anwar-2, anwar-3...) the same way category slugs do.
    const { data: existingProfiles } = await supabase.from("profiles").select("username");
    const existingUsernames = new Set((existingProfiles || []).map((p) => p.username));
    let username = baseUsername;
    let suffix = 2;
    while (existingUsernames.has(username)) {
      username = `${baseUsername}-${suffix}`;
      suffix += 1;
    }

    const supabaseAdmin = createAdminClient();
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: usernameToEmail(username),
      password,
      email_confirm: true,
      user_metadata: {
        username,
        display_name: displayName,
        role,
      },
    });

    if (error) {
      return { error: friendlyDbError(error) };
    }

    if (needsApproval && created?.user?.id) {
      await supabaseAdmin.from("profiles").update({ needs_approval: true }).eq("id", created.user.id);
    }

    await supabaseAdmin.from("audit_log").insert({
      actor_id: admin.id,
      action: "user_created",
      target_type: "profile",
      target_id: created?.user?.id,
      detail: `${admin.display_name} created ${role} account "${displayName}" (${username})${needsApproval ? ", requires approval" : ""}`,
    });

    revalidatePath("/account/users");
    redirect("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updateUserRole(userId, formData) {
  try {
    const actor = await requireAdmin();
    if (actor.id === userId) {
      // Prevent an admin from accidentally locking themselves out of
      // admin access via their own user-management screen.
      return;
    }

    const role = formData.get("role");
    if (!VALID_ROLES.includes(role)) return;

    const supabase = await createClient();
    const { data: target } = await supabase.from("profiles").select("display_name, role").eq("id", userId).single();
    await supabase.from("profiles").update({ role }).eq("id", userId);

    if (target && target.role !== role) {
      await createAdminClient().from("audit_log").insert({
        actor_id: actor.id,
        action: "role_changed",
        target_type: "profile",
        target_id: userId,
        detail: `${actor.display_name} changed ${target.display_name}'s role from ${target.role} to ${role}`,
      });
    }

    revalidatePath("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    console.error("updateUserRole failed:", err);
  }
}

export async function updateUserApproval(userId, formData) {
  try {
    const actor = await requireAdmin();
    const needsApproval = formData.get("needs_approval") === "on";
    const supabase = await createClient();
    const { data: target } = await supabase.from("profiles").select("display_name").eq("id", userId).single();
    const { error } = await supabase.from("profiles").update({ needs_approval: needsApproval }).eq("id", userId);
    if (error) return;

    await createAdminClient().from("audit_log").insert({
      actor_id: actor.id,
      action: needsApproval ? "approval_required_enabled" : "approval_required_disabled",
      target_type: "profile",
      target_id: userId,
      detail: `${actor.display_name} ${needsApproval ? "turned on" : "turned off"} approval requirement for ${target?.display_name || "a user"}`,
    });

    revalidatePath("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    console.error("updateUserApproval failed:", err);
  }
}

export async function setUserActive(userId, nextActive) {
  try {
    const actor = await requireAdmin();
    if (actor.id === userId) return;

    const supabase = await createClient();
    const { data: target } = await supabase.from("profiles").select("display_name").eq("id", userId).single();
    await supabase.from("profiles").update({ active: nextActive }).eq("id", userId);

    // Block/unblock sign-in at the auth level too, not just app-level
    // permissions - so "Deactivate" actually locks them out, not just
    // demotes them to read-only.
    const supabaseAdmin = createAdminClient();
    await supabaseAdmin.auth.admin.updateUserById(userId, {
      ban_duration: nextActive ? "none" : "876000h",
    });

    await supabaseAdmin.from("audit_log").insert({
      actor_id: actor.id,
      action: nextActive ? "user_activated" : "user_deactivated",
      target_type: "profile",
      target_id: userId,
      detail: `${actor.display_name} ${nextActive ? "reactivated" : "deactivated"} ${target?.display_name || "a user"}`,
    });

    revalidatePath("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    console.error("setUserActive failed:", err);
  }
}

export async function resetUserPassword(prevState, formData) {
  try {
    await requireAdmin();

    const userId = formData.get("user_id");
    const password = formData.get("password");

    if (!password || password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }

    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });
    if (error) return { error: friendlyDbError(error) };

    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
