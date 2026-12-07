import { redirect } from "next/navigation";
import { getSessionProfile, isAdmin } from "@/lib/auth";
import { IMPORT_CATEGORIES } from "@/lib/importCategories";
import ImportCategoryRow from "./ImportCategoryRow";

export default async function ImportPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!isAdmin(profile)) redirect("/account");

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-sm font-medium">Import catalog data</h1>
      <p className="mb-3 text-xs text-muted">
        Run each category one at a time, from a Google Sheet tab or an uploaded .xlsx/.xls/.csv file.
        Leave &quot;Actually import&quot; unchecked first to preview what would happen — nothing is
        saved until you tick it and run that row again.
      </p>
      <div className="flex flex-col gap-2">
        {IMPORT_CATEGORIES.map(({ label, slug }) => (
          <ImportCategoryRow key={slug} label={label} slug={slug} />
        ))}
      </div>
    </div>
  );
}
