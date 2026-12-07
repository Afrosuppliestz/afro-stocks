export default function ItemCard({ item }) {
  const isOut = Number(item.total_stock) === 0;
  const isLow =
    !isOut &&
    item.low_stock_threshold != null &&
    Number(item.total_stock) <= Number(item.low_stock_threshold);

  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {item.photo_url ? (
            <img src={item.photo_url} alt="" className="h-11 w-11 shrink-0 rounded-[11px] object-cover" />
          ) : (
            <div className="h-11 w-11 shrink-0 rounded-[11px] bg-chip-alt" />
          )}
          <div className="min-w-0">
            <p className="truncate font-mono text-[14.5px] font-semibold tracking-tight">{item.code || item.name}</p>
            {item.code && item.name ? <p className="truncate text-[13px] text-muted">{item.name}</p> : null}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div
            className={`font-mono text-[26px] leading-none font-semibold tracking-tight ${
              isOut ? "text-bad" : isLow ? "text-low" : ""
            }`}
          >
            {item.total_stock}
          </div>
          <div
            className={`mt-0.5 font-mono text-[10px] tracking-wider uppercase ${
              isOut ? "text-bad" : isLow ? "text-low" : "text-faint"
            }`}
          >
            {isOut ? "out" : isLow ? "low stock" : "in stock"}
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-md bg-chip px-2 py-0.5 text-[11px] text-muted">{item.category_name}</span>
        {item.size_cm ? <span className="rounded-md bg-chip px-2 py-0.5 text-[11px] text-muted">{item.size_cm}</span> : null}
        {item.packaging ? <span className="rounded-md bg-chip px-2 py-0.5 text-[11px] text-muted">{item.packaging}</span> : null}
      </div>

      {item.description ? <p className="mt-2 text-xs text-muted">{item.description}</p> : null}

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <div className="flex items-center gap-1.5 rounded-[7px] bg-chip px-2.5 py-1 font-mono text-[11.5px] text-muted">
          TOWN <b className="font-semibold text-ink">{item.town_stock}</b>
        </div>
        <div className="flex items-center gap-1.5 rounded-[7px] bg-chip px-2.5 py-1 font-mono text-[11.5px] text-muted">
          Warehouse <b className="font-semibold text-ink">{item.warehouse_stock}</b>
        </div>
        {item.reserved_qty > 0 ? (
          <div className="flex items-center gap-1.5 rounded-[7px] bg-low-bg px-2.5 py-1 font-mono text-[11.5px] text-low">
            {item.reserved_qty} held
          </div>
        ) : null}
      </div>

      {item.location_summary ? <p className="mt-2 text-[11px] text-faint">{item.location_summary}</p> : null}
    </div>
  );
}
