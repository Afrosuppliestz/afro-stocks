import { redirect } from "next/navigation";
import { getSessionProfile, isAdmin } from "@/lib/auth";
import ImportTabRow from "./ImportTabRow";

const TABS = [
  "Floor tiles",
  "Wall tiles",
  "WC",
  "Wash Basin",
  "Sinks",
  "Donald",
  "Kludi",
  "Pool Tiles",
  "Tile Accessories",
  "Carpet Tiles",
  "Steps & Risers",
  "Bathroom Accessories",
  "Roofing Tiles",
];

export default async function ImportSheetPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!isAdmin(profile)) redirect("/account");

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-sm font-medium">Import from Google Sheet</h1>
      <p className="mb-3 text-xs text-muted">
        Run each category one at a time. Leave &quot;Actually import&quot; unchecked first to preview what would
        happen — nothing is saved until you tick it and run that row again.
      </p>
      <div className="flex flex-col gap-2">
        {TABS.map((tab) => (
          <ImportTabRow key={tab} tabName={tab} />
        ))}
      </div>
    </div>
  );
}
