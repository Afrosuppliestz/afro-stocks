import SaleRow from "./SaleRow";

export default function SaleBatchCard({ sales, warehouses, canEdit }) {
  const first = sales[0];
  const itemCount = sales.length;

  return (
    <div className="rounded-2xl border border-line bg-white p-3.5 text-sm">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">
            {first.customer_name}
            {itemCount > 1 ? <span className="ml-1.5 font-mono text-xs font-normal text-faint">· {itemCount} items</span> : null}
          </p>
          <p className="text-[11px] text-faint">
            {first.warehouses?.name} · {new Date(first.sold_at).toLocaleDateString()} · sold by {first.profiles?.display_name}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {sales.map((sale) => (
          <SaleRow key={sale.id} sale={sale} warehouses={warehouses} canEdit={canEdit} />
        ))}
      </div>
    </div>
  );
}
