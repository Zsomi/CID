import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FolderOpen,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

import { DutyTimer } from "@/components/duty-timer";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import {
  computeDutyTotals,
  formatDateTimeHu,
  formatDurationHuman,
} from "@/lib/duty";
import { hasPermission, PERMISSION_LABELS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";
import { ToastNotice } from "@/components/action-toast";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ toast?: string }>;
}) {
  const { toast: toastKey } = await searchParams;
  const successMessage =
    toastKey === "login"
      ? "Sikeres bejelentkezés."
      : toastKey === "registered"
        ? "Sikeres regisztráció, üdv a CID rendszerben!"
        : undefined;
  const context = await requireCharacterContext();
  const { character } = context;

  const [openCases, highPriorityCases, recentCases, sessions] =
    await Promise.all([
      prisma.case.count({ where: { status: { not: "CLOSED" } } }),
      prisma.case.count({
        where: { status: { not: "CLOSED" }, priority: "HIGH" },
      }),
      prisma.case.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          caseNumber: true,
          title: true,
          status: true,
          priority: true,
          createdAt: true,
          createdBy: { select: { icName: true } },
        },
      }),
      prisma.dutySession.findMany({
        where: { characterId: character.id },
        orderBy: { startedAt: "desc" },
        take: 100,
      }),
    ]);

  const activeSession = sessions.find((session) => session.endedAt === null);
  const totals = computeDutyTotals(sessions);

  const permissionLabels = character.rank.permissions
    .filter((permission) => hasPermission(character.rank, permission))
    .map((permission) => PERMISSION_LABELS[permission]);
  const canViewTeamDuty = hasPermission(character.rank, "DUTY_MANAGE_OTHERS");
  const teamOnDuty = canViewTeamDuty
    ? await prisma.dutySession.findMany({
        where: {
          endedAt: null,
          character: { isActive: true, archivedAt: null },
        },
        orderBy: { startedAt: "asc" },
        select: {
          id: true,
          startedAt: true,
          character: {
            select: {
              icName: true,
              rank: { select: { name: true } },
            },
          },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <ToastNotice success={successMessage} clearQuery="toast" />
      <PageHeader
        title={`Üdv, ${character.icName}`}
        description="A CID nyomozati rendszer irányítópultja. Itt látod az aktív ügyeket és a saját szolgálati állapotodat."
        actions={
          <Link
            href="/cases"
            className={cn(buttonVariants({ variant: "default", size: "lg" }))}
          >
            <FolderOpen className="size-4" />
            Akták
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FolderOpen}
          label="Aktív ügyek"
          value={String(openCases)}
          hint="Nyitott és folyamatban lévő akták"
        />
        <StatCard
          icon={ShieldAlert}
          label="Kiemelt ügyek"
          value={String(highPriorityCases)}
          hint="Aktív, kiemelt prioritású akták"
          tone="danger"
        />
        <StatCard
          icon={Clock}
          label="Duty státusz"
          value={activeSession ? "SZOLGÁLATBAN" : "LEADVA"}
          hint={
            activeSession
              ? `Kezdés: ${formatDateTimeHu(activeSession.startedAt)}`
              : "Jelenleg nem vagy szolgálatban"
          }
          tone={activeSession ? "success" : "muted"}
          footer={
            activeSession ? (
              <DutyTimer
                startedAt={activeSession.startedAt.toISOString()}
                className="font-mono text-lg font-extrabold tracking-tight text-success tabular-nums"
              />
            ) : undefined
          }
        />
        <StatCard
          icon={TrendingUp}
          label="Heti duty"
          value={formatDurationHuman(totals.last7DaysMs)}
          hint={`30 nap: ${formatDurationHuman(totals.last30DaysMs)}`}
          tone="gold"
        />
      </div>

      {canViewTeamDuty ? (
        <section className="panel p-5">
          <div className="panel-title flex items-center justify-between gap-3">
            <span>Szolgálatban</span>
            <span className="rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
              {teamOnDuty.length} fő
            </span>
          </div>
          {teamOnDuty.length > 0 ? (
            <ul className="divide-y divide-border">
              {teamOnDuty.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      {session.character.icName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {session.character.rank.name}
                    </div>
                  </div>
                  <DutyTimer
                    startedAt={session.startedAt.toISOString()}
                    className="font-mono text-sm font-bold text-success tabular-nums"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-5 text-center text-sm text-muted-foreground">
              Jelenleg senki nincs szolgálatban.
            </p>
          )}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="panel p-5">
          <div className="panel-title flex items-center justify-between">
            <span>Legutóbbi akták</span>
            <Link
              href="/cases"
              className="flex items-center gap-1 text-[11px] font-semibold text-cyan hover:underline"
            >
              Összes <ArrowRight className="size-3" />
            </Link>
          </div>

          {recentCases.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Még nincs rögzített akta. Az elsőt a Nyomozati akták menüben
              hozhatod létre.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentCases.map((record) => (
                <li
                  key={record.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-cyan">
                        {record.caseNumber}
                      </span>
                      {record.priority === "HIGH" ? (
                        <Badge
                          variant="outline"
                          className="border-destructive/50 bg-destructive/10 text-[10px] font-bold text-red-300"
                        >
                          KIEMELT
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                      {record.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {record.createdBy.icName} ·{" "}
                      {formatDateTimeHu(record.createdAt)}
                    </div>
                  </div>
                  <StatusPill status={record.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="panel p-5">
            <div className="panel-title">Saját jogosultságok</div>
            <div className="mt-3 text-xs text-muted-foreground">
              A(z){" "}
              <span className="font-semibold text-foreground">
                {character.rank.name}
              </span>{" "}
              rang jelenlegi jogai:
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {permissionLabels.length > 0 ? (
                permissionLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-soft"
                  >
                    {label}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">
                  Nincs külön jogosultság.
                </span>
              )}
            </div>
          </section>

          <section className="panel p-5">
            <div className="panel-title">Gyors műveletek</div>
            <div className="mt-3 grid gap-2">
              <QuickLink
                href="/cases"
                title="Új akta rögzítése"
                description="Új nyomozati ügy felvétele"
              />
              <QuickLink
                href="/duty"
                title="Duty kezelése"
                description="Szolgálat indítása vagy lezárása"
              />
              <QuickLink
                href="/intel"
                title="Szabályzat"
                description="Feladatok és rangleírások"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
  footer,
}: {
  icon: typeof FolderOpen;
  label: string;
  value: string;
  hint: string;
  tone?: "default" | "danger" | "success" | "gold" | "muted";
  footer?: React.ReactNode;
}) {
  const tones: Record<typeof tone, string> = {
    default: "border-cyan/25 text-cyan",
    danger: "border-destructive/40 text-red-300",
    success: "border-success/40 text-success",
    gold: "border-gold/40 text-gold",
    muted: "border-border text-muted-foreground",
  };

  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </span>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-md border bg-secondary/40",
            tones[tone],
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-3 text-xl font-extrabold tracking-tight text-foreground">
        {value}
      </div>
      {footer ? <div className="mt-1">{footer}</div> : null}
      <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

function StatusPill({ status }: { status: "OPEN" | "IN_PROGRESS" | "CLOSED" }) {
  const map = {
    OPEN: { label: "Nyitott", cls: "border-cyan/40 text-cyan-soft" },
    IN_PROGRESS: {
      label: "Folyamatban",
      cls: "border-warning/50 text-amber-300",
    },
    CLOSED: { label: "Lezárt", cls: "border-success/40 text-success" },
  } as const;

  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase",
        map[status].cls,
      )}
    >
      {map[status].label}
    </span>
  );
}

function QuickLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-md border border-border bg-secondary/30 px-3 py-2.5 transition-colors hover:border-cyan/40 hover:bg-accent/60"
    >
      <div>
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="text-[11px] text-muted-foreground">{description}</div>
      </div>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-cyan" />
    </Link>
  );
}
