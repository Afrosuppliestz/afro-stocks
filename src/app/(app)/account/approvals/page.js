import { redirect } from "next/navigation";
import { getSessionProfile, canApprove } from "@/lib/auth";
import { createClient } from "@/lib/supabaseServer";
import ApprovalCard from "./ApprovalCard";

export default async function ApprovalsPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!canApprove(profile)) redirect("/account");

  const supabase = await createClient();

  const { data: pending } = await supabase
    .from("pending_requests")
    .select("*, profiles!pending_requests_requested_by_fkey(display_name)")
    .eq("status", "pending")
    .order("requested_at", { ascending: true });

  const { data: warehouses } = await supabase.from("warehouses").select("id, name");
  const warehouseNameById = Object.fromEntries((warehouses || []).map((w) => [w.id, w.name]));

  const itemIds = [...new Set((pending || []).flatMap((p) => p.payload?.lines?.map((l) => l.item_id) || []))];
  const { data: items } =
    itemIds.length > 0 ? await supabase.from("items").select("id, code, name").in("id", itemIds) : { data: [] };
  const itemById = Object.fromEntries((items || []).map((i) => [i.id, i]));

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-3 text-sm font-medium">Approvals</h1>
      <div className="flex flex-col gap-3">
        {(pending || []).map((request) => (
          <ApprovalCard
            key={request.id}
            request={request}
            requesterName={request.profiles?.display_name || "Someone"}
            warehouseNameById={warehouseNameById}
            itemById={itemById}
          />
        ))}
        {(pending || []).length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">Nothing waiting for approval.</p>
        ) : null}
      </div>
    </div>
  );
}
