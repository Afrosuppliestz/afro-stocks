const BADGE_STYLES = {
  sale: "bg-chip text-muted",
  transfer: "bg-chip text-muted",
  transfer_in: "bg-chip text-muted",
  transfer_out: "bg-chip text-muted",
  return_in: "bg-low-bg text-low",
  return: "bg-low-bg text-low",
  adjustment_in: "bg-chip text-muted",
  adjustment_out: "bg-chip text-muted",
  opening_balance: "bg-chip text-muted",
  stock_check: "bg-low-bg text-low",
  reservation_created: "bg-chip text-muted",
  reservation_released: "bg-chip text-muted",
  reservation_fulfilled: "bg-chip text-muted",
  user_created: "bg-chip-alt text-ink",
  role_changed: "bg-chip-alt text-ink",
  approval_required_enabled: "bg-chip-alt text-ink",
  approval_required_disabled: "bg-chip-alt text-ink",
  user_activated: "bg-chip-alt text-ink",
  user_deactivated: "bg-bad-bg text-bad",
  category_created: "bg-chip-alt text-ink",
  items_archived: "bg-chip-alt text-ink",
};

export default function ActivityRow({ entry }) {
  const date = new Date(entry.at);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-sm">
      <span
        className={`shrink-0 whitespace-nowrap rounded-[7px] px-2 py-1 font-mono text-[10.5px] font-semibold ${
          BADGE_STYLES[entry.type] || "bg-chip text-muted"
        }`}
      >
        {entry.badge}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate">
          <span className="font-mono font-semibold">{entry.itemCode}</span>
          {entry.qty ? <span className="ml-2 font-mono text-muted">{entry.qty}</span> : null}
        </p>
        <p className="truncate text-xs text-faint">{entry.detail}</p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-xs text-muted">{entry.actor || "—"}</p>
        <p className="font-mono text-[10px] text-faint">
          {date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}{" "}
          {date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}
