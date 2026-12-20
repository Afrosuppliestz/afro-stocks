"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";
import { SearchIcon, SalesIcon, SummaryIcon, HoldIcon, TransferIcon, StockInIcon } from "./icons";
import NotificationBell from "./NotificationBell";

const NAV_ITEMS = [
  { href: "/", label: "Search", Icon: SearchIcon },
  { href: "/stock-in", label: "Stock in", Icon: StockInIcon },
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
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-[212px] shrink-0 flex-col gap-6 border-r border-line bg-white px-3.5 py-5 md:flex">
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2">
            <Image src="/logo-lockup.png" alt="Afro Supplies" width={123} height={78} className="h-[34px] w-auto" priority />
            <span className="text-[19px] font-bold tracking-tight">Stocks</span>
          </div>
          <NotificationBell />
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
          <NotificationBell />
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
