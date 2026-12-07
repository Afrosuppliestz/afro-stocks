"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

function SearchIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M12.8 12.8L17 17" />
    </svg>
  );
}
function SalesIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 2.5h10v15l-2.5-1.6-2.5 1.6-2.5-1.6L5 17.5z" />
      <path d="M8 7h4M8 10.5h4" />
    </svg>
  );
}
function SummaryIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M5 16.5v-4.5M10 16.5v-11M15 16.5v-7" />
    </svg>
  );
}
function HoldIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 2.8h9v14.4l-4.5-3.6-4.5 3.6z" />
    </svg>
  );
}
function TransferIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 6.5h11M11.5 3.5l3 3-3 3" />
      <path d="M16.5 13.5h-11M8.5 10.5l-3 3 3 3" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Search", Icon: SearchIcon },
  { href: "/sales", label: "Sales", Icon: SalesIcon },
  { href: "/reservations", label: "Hold", Icon: HoldIcon },
  { href: "/transfers", label: "Transfer", Icon: TransferIcon },
  { href: "/reports", label: "Reports", Icon: SummaryIcon },
];

function initials(name) {
  return (name || "")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function NavShell({ profile, children }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-[212px] shrink-0 flex-col gap-6 border-r border-line bg-white px-3.5 py-5 md:flex">
        <div className="flex items-center gap-2 px-2">
          <Image src="/logo-lockup.png" alt="Afro Supplies" width={123} height={78} className="h-[34px] w-auto" priority />
          <span className="text-[19px] font-bold tracking-tight">Stocks</span>
        </div>

        <nav className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-sm ${
                  active ? "bg-ink font-medium text-white" : "text-muted hover:bg-chip"
                }`}
              >
                <Icon />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center gap-2.5 px-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-chip-alt font-mono text-[11px] font-semibold text-muted">
            {initials(profile.display_name)}
          </div>
          <div className="flex flex-col">
            <Link href="/account" className="text-[13px] font-medium hover:underline">
              {profile.display_name}
            </Link>
            <span className="font-mono text-[10px] tracking-wider text-faint uppercase">
              {profile.role.replace("_", " ")}
            </span>
          </div>
        </div>

        <form action={logout}>
          <button className="w-full rounded-[10px] border border-pink-300 px-3 py-1.5 text-xs text-pink-600">Sign out</button>
        </form>
      </aside>

      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-line bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Image src="/logo-lockup.png" alt="Afro Supplies" width={123} height={78} className="h-[30px] w-auto" priority />
          <span className="text-[19px] font-bold tracking-tight">Stocks</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/account" className="text-xs leading-none text-muted">
            {profile.display_name}
          </Link>
          <form action={logout} className="flex items-center">
            <button
              type="submit"
              className="m-0 appearance-none border-0 bg-transparent p-0 font-sans text-xs leading-none text-muted"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      <main className="flex-1 px-4 py-4 pb-24 md:px-7 md:py-6 md:pb-6">{children}</main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white px-1 pt-2.5 pb-5 md:hidden">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-[46px] flex-1 flex-col items-center justify-center gap-1 ${
                active ? "text-ink" : "text-faint"
              }`}
            >
              <Icon />
              <span className={`text-[10.5px] tracking-[0.01em] ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
