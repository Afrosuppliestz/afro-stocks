// Shared icon set - previously each of these was redefined inline wherever
// it was used (e.g. the search glass appeared identically in NavShell,
// SearchBar, and HomeSearch), which invites the copies to quietly drift
// apart over time.

export function SearchIcon({ size = 19, stroke = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M12.8 12.8L17 17" />
    </svg>
  );
}

export function SalesIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 2.5h10v15l-2.5-1.6-2.5 1.6-2.5-1.6L5 17.5z" />
      <path d="M8 7h4M8 10.5h4" />
    </svg>
  );
}

export function SummaryIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M5 16.5v-4.5M10 16.5v-11M15 16.5v-7" />
    </svg>
  );
}

export function HoldIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 2.8h9v14.4l-4.5-3.6-4.5 3.6z" />
    </svg>
  );
}

export function TransferIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 6.5h11M11.5 3.5l3 3-3 3" />
      <path d="M16.5 13.5h-11M8.5 10.5l-3 3 3 3" />
    </svg>
  );
}

export function StockInIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7l7-4.5L17 7v8.5L10 20 3 15.5z" />
      <path d="M10 10.5v6M10 10.5L3 7M10 10.5l7-3.5" />
    </svg>
  );
}

export function BellIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8a5 5 0 0 1 10 0c0 3.5 1 4.5 1.5 5.5H3.5C4 12.5 5 11.5 5 8Z" />
      <path d="M8.3 16a1.7 1.7 0 0 0 3.4 0" />
    </svg>
  );
}
