import { Clock, Timer, TrendingUp } from "lucide-react";

import { DutyTimer } from "@/components/duty-timer";
import { PageHeader } from "@/components/page-header";
import { cn } from "cn";
import {
  computeDutyTotals,
  currentTime,
  DAY_MS,
  formatDateTimeHu,
  formatDurationHuman,
  formatTimeHu,
} from "@/lib/duty";
import { canManageDutyFor } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

import { DutyAdminPanel, type DutyAdminEntry } from "./duty-admin-panel";
import { DutyToggle } from "./duty-toggle";

export const metadata = { title: "Szolgálati idő" };

export default async function DutyPage() {
  const context = await requireCharacterContext();
  const { character } = context;

  const sessions = await prisma.dutySession.findMany({
    where: { characterId: character.id },
    orderBy: { startedAt: "desc" },
    take: 50,
    include: { closedBy: { select: { icName: true } } },
  });

  const activeSession = sessions.find((session) => session.endedAt === null);
  const totals = computeDutyTotals(sessions);
  const now = currentTime();
  const canManageOthers = context.permissions.includes("DUTY_MANAGE_OTHERS");

  let adminEntries: DutyAdminEntry[] = [];

  if (canManageOthers) {
    const teamCharacters = await prisma.character.findMany({
      where: {
        archivedAt: null,
        isActive: true,
        id: { not: character.id },
      },
      include: { rank: true },
      orderBy: [{ rank: { level: "desc" } }, { icName: "asc" }],
    });

    const since = new Date(now.getTime() - 30 * DAY_MS);
    const teamSessions = await prisma.dutySession.findMany({
      where: {
        OR: [{ startedAt: { gte: since } }, { endedAt: null }],
      },
      select: {
        id: true,
        characterId: true,
        startedAt: true,
        endedAt: true,
      },
    });

    const sessionsByCharacter = new Map<string, typeof teamSessions>();
    for (const session of teamSessions) {
      const list = sessionsByCharacter.get(session.characterId) ?? [];
      list.push(session);
      sessionsByCharacter.set(session.characterId, list);
    }

    const actor = { characterId: character.id, rank: character.rank };

    adminEntries = teamCharacters.map((teamCharacter) => {
      const characterSessions = sessionsByCharacter.get(teamCharacter.id) ?? [];
      const teamTotals = computeDutyTotals(characterSessions, now);
      const openSession = characterSessions.find(
        (session) => session.endedAt === null,
      );

      return {
        characterId: teamCharacter.id,
        icName: teamCharacter.icName,
        rankName: teamCharacter.rank.name,
        rankLevel: teamCharacter.rank.level,
        onDuty: Boolean(openSession),
        startedAt: openSession?.startedAt.toISOString() ?? null,
        last7DaysMs: teamTotals.last7DaysMs,
        last30DaysMs: teamTotals.last30DaysMs,
        manageable: canManageDutyFor(actor, {
          characterId: teamCharacter.id,
          rank: teamCharacter.rank,
        }),
      };
    });
  }

  const teamOnDuty = adminEntries.filter((entry) => entry.onDuty).length;

  const teamWeeklyMs = adminEntries.reduce(
    (total, entry) => total + entry.last7DaysMs,
    0,
  );
  const teamMonthlyMs = adminEntries.reduce(
    (total, entry) => total + entry.last30DaysMs,
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Szolgálati idő"
        description="A duty idő a szerver által rögzített kezdés és zárás alapján számolódik, így nem manipulálható a böngésző órájával."
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="panel p-5">
          <div className="panel-title">Aktuális duty</div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                {activeSession ? "Futó szolgálat" : "Nincs aktív szolgálat"}
              </div>
              {activeSession ? (
                <>
                  <DutyTimer
                    startedAt={activeSession.startedAt.toISOString()}
                    className="mt-2 block font-mono text-4xl font-extrabold tracking-tight text-warning tabular-nums"
                  />
                  <div className="mt-1 text-xs text-muted-foreground">
                    Kezdés: {formatDateTimeHu(activeSession.startedAt)} ·{" "}
                    {formatDurationHuman(
                      now.getTime() - activeSession.startedAt.getTime(),
                    )}{" "}
                    eddig
                  </div>
                </>
              ) : (
                <div className="mt-2 font-mono text-4xl font-extrabold tracking-tight text-muted-foreground tabular-nums">
                  00:00:00
                </div>
              )}
            </div>

            <div
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-extrabold tracking-wide",
                activeSession
                  ? "border-success/50 bg-success/10 text-success"
                  : "border-border bg-muted text-muted-foreground",
              )}
            >
              {activeSession ? "SZOLGÁLATBAN" : "LEADVA"}
            </div>
          </div>

          <div className="mt-5">
            <DutyToggle isOnDuty={Boolean(activeSession)} />
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <SummaryCard
            icon={TrendingUp}
            label="Elmúlt 7 nap"
            value={formatDurationHuman(totals.last7DaysMs)}
            tone="success"
          />
          <SummaryCard
            icon={Clock}
            label="Elmúlt 30 nap"
            value={formatDurationHuman(totals.last30DaysMs)}
            tone="cyan"
          />
          <SummaryCard
            icon={Timer}
            label="Összes rögzített duty"
            value={formatDurationHuman(totals.totalMs)}
            tone="gold"
          />
        </section>
      </div>

      {canManageOthers ? (
        <section className="panel p-5">
          <div className="panel-title flex flex-wrap items-center justify-between gap-2">
            <span>Vezetői duty-kezelés</span>
            <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {adminEntries.length} karakter · {teamOnDuty} szolgálatban
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Csak nálad alacsonyabb rangú karaktert dutyztathatsz ki vagy
            zárhatod le a szolgálatát. A vezetői lezárás okaként „LEADER” kerül
            a naplóba.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <SummaryCard
              icon={TrendingUp}
              label="Csapat összesítés – 7 nap"
              value={formatDurationHuman(teamWeeklyMs)}
              tone="success"
            />
            <SummaryCard
              icon={Clock}
              label="Csapat összesítés – 30 nap"
              value={formatDurationHuman(teamMonthlyMs)}
              tone="cyan"
            />
            <SummaryCard
              icon={Timer}
              label="Csapat szolgálatban"
              value={String(teamOnDuty)}
              tone="gold"
            />
          </div>

          <div className="mt-3">
            <DutyAdminPanel entries={adminEntries} />
          </div>
        </section>
      ) : null}

      <section className="panel p-5">
        <div className="panel-title">Szolgálati napló</div>

        {sessions.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Még nincs lezárt szolgálati időszakod.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {sessions.map((session) => {
              const durationMs = Math.max(
                0,
                (session.endedAt?.getTime() ?? now.getTime()) -
                  session.startedAt.getTime(),
              );

              return (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-success">
                        {formatDurationHuman(durationMs)}
                      </span>
                      {session.endedAt === null ? (
                        <span className="rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                          FUT
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatDateTimeHu(session.startedAt)} –{" "}
                      {session.endedAt
                        ? formatTimeHu(session.endedAt)
                        : "jelenleg"}
                      {session.closedBy
                        ? ` · Lezárta: ${session.closedBy.icName}`
                        : ""}
                    </div>
                  </div>

                  <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {session.closeReason === "LEADER"
                      ? "VEZETŐI LEZÁRÁS"
                      : session.closeReason === "ACCOUNT_DELETED"
                        ? "FIÓK TÖRLÉS"
                        : "SAJÁT LEZÁRÁS"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  tone: "success" | "cyan" | "gold";
}) {
  const tones = {
    success: "border-success/30 text-success",
    cyan: "border-cyan/30 text-cyan",
    gold: "border-gold/30 text-gold",
  } as const;

  return (
    <div className="panel flex items-center gap-4 p-4">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-md border bg-secondary/40",
          tones[tone],
        )}
      >
        <Icon className="size-5" />
      </span>
      <div>
        <div className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </div>
        <div className="mt-0.5 text-lg font-extrabold tracking-tight text-foreground">
          {value}
        </div>
      </div>
    </div>
  );
}
