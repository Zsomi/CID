"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  ScrollText,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { CidBadge } from "@/components/cid-badge";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/_actions/auth";
import type { Permission } from "@/lib/permissions";
import { cn } from "cn";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Áttekintés",
    items: [
      { href: "/dashboard", label: "Irányítópult", icon: LayoutDashboard },
      { href: "/cases", label: "Nyomozati akták", icon: FolderOpen },
      { href: "/duty", label: "Szolgálati idő", icon: Clock },
      { href: "/intel", label: "Szabályzat & rangok", icon: ScrollText },
    ],
  },
  {
    label: "Állomány",
    items: [
      {
        href: "/ranks",
        label: "Rangok kiosztása",
        icon: ShieldCheck,
        permission: "RANK_ASSIGN",
      },
      {
        href: "/audit",
        label: "Audit napló",
        icon: History,
        permission: "AUDIT_VIEW",
      },
      { href: "/profile", label: "Saját profil", icon: UserRound },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  children,
  icName,
  rankName,
  discordName,
  permissions,
  dutyActive,
}: {
  children: ReactNode;
  icName: string;
  rankName: string;
  discordName: string | null;
  permissions: Permission[];
  dutyActive: boolean;
}) {
  const pathname = usePathname();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.permission || permissions.includes(item.permission),
    ),
  })).filter((group) => group.items.length > 0);

  const current =
    groups
      .flatMap((group) => group.items)
      .find((item) => isActive(pathname, item.href))?.label ?? "CID";

  return (
    <div className="min-h-screen md:grid md:grid-cols-[290px_1fr]">
      <aside className="flex flex-col border-b border-sidebar-border bg-sidebar/95 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <CidBadge size="md" />
          <div>
            <div className="text-xl leading-none font-extrabold text-white">
              CID
            </div>
            <div className="mt-1 text-[9px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Criminal Investigation
              <br />
              Division
            </div>
          </div>
        </div>

        <div className="px-5 pt-5">
          <div className="mb-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
            Szolgálati modulok
          </div>
          <div className="flex items-center gap-2 rounded-md border border-sidebar-border bg-secondary/60 px-3 py-2">
            <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-cyan-soft">
              CID
            </span>
            <span className="text-[11px] font-bold tracking-wide text-secondary-foreground uppercase">
              Investigation Unit
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {groups.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="mb-2 px-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm font-semibold transition-colors",
                        active
                          ? "border-cyan/60 bg-accent text-white shadow-[inset_2px_0_0_var(--cyan)]"
                          : "border-transparent text-sidebar-foreground hover:border-sidebar-border hover:bg-sidebar-accent/60",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-cyan" : "text-muted-foreground",
                        )}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border px-5 py-4">
          <div className="truncate text-sm font-bold text-white">{icName}</div>
          <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {rankName}
            {discordName ? ` · ${discordName}` : ""}
          </div>
          <form action={logoutAction} className="mt-3">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 border-border bg-secondary/40 text-secondary-foreground hover:bg-secondary"
            >
              <LogOut className="size-3.5" />
              Kijelentkezés
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <span className="text-cyan">CID</span>
            <span className="text-border">/</span>
            <span className="text-foreground">{current}</span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-extrabold tracking-wide",
                dutyActive
                  ? "border-success/60 bg-success/10 text-success"
                  : "border-border bg-muted text-muted-foreground",
              )}
            >
              DUTY: {dutyActive ? "SZOLGÁLATBAN" : "LEADVA"}
            </span>
            <span className="hidden rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 text-[11px] font-bold text-cyan-soft sm:inline">
              {rankName}
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div key={pathname} className="page-content-enter">
            {children}
          </div>
        </main>

        <footer className="border-t border-border px-4 py-4 text-[11px] text-muted-foreground md:px-8">
          CID Nyomozati Rendszer · Criminal Investigation Division · Az adatok
          szerveroldalon, közösen tárolódnak.
        </footer>
      </div>
    </div>
  );
}
