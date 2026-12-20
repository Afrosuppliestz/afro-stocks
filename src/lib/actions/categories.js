"use server";

import { createClient } from "../supabaseServer";
import { createAdminClient } from "../supabaseAdmin";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireAdmin, friendlyError, friendlyDbError, slugify } from "./shared";

export async function createCategory(prevState, formData) {
  try {
    const admin = await requireAdmin();
    const supabase = await createClient();

    const name = (formData.get("name") || "").trim();
    if (!name) return { error: "Enter a category name." };

    const baseSlug = slugify(name);
    if (!baseSlug) return { error: "That name needs at least one letter or number." };

    const { data: existing } = await supabase.from("categories").select("slug, sort_order");

    const existingSlugs = new Set((existing || []).map((c) => c.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (existingSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const nextSortOrder = (existing || []).reduce((max, c) => Math.max(max, c.sort_order ?? 0), -1) + 1;

    const { data: category, error } = await supabase
      .from("categories")
      .insert({ name, slug, sort_order: nextSortOrder })
      .select()
      .single();

    if (error) return { error: friendlyDbError(error) };

    await createAdminClient().from("audit_log").insert({
      actor_id: admin.id,
      action: "category_created",
      target_type: "category",
      target_id: category.id,
      detail: `${admin.display_name} created category "${name}"`,
    });

    revalidatePath("/categories");
    redirect(`/categories/${slug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
