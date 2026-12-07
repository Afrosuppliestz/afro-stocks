import { createClient } from "@/lib/supabaseServer";
import ReservationForm from "./ReservationForm";
import ReservationRow from "./ReservationRow";

export default async function ReservationsPage() {
  const supabase = await createClient();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: reservations } = await supabase
    .from("reservations_effective")
    .select("*, items(code, name), profiles(display_name)")
    .order("hold_until")
    .limit(100);

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <div>
        <h1 className="mb-3 text-sm font-medium">New reservation</h1>
        <ReservationForm />
      </div>
      <div>
        <h1 className="mb-3 text-sm font-medium">Reservations</h1>
        <div className="flex flex-col gap-2">
          {(reservations || []).map((r) => (
            <ReservationRow key={r.id} r={r} warehouses={warehouses || []} />
          ))}
          {reservations && reservations.length === 0 ? (
            <p className="py-8 text-center text-sm text-faint">No reservations yet.</p>
          ) : null}
        </div>
        <p className="mt-3 text-[11px] text-faint">
          Greyed rows have passed their hold date and are automatically excluded from Reserved Qty.
        </p>
      </div>
    </div>
  );
}
