"use client";

import { useActionState } from "react";

import {
  startDutyForAction,
  stopDutyForAction,
  type DutyFormState,
} from "@/app/_actions/duty";
import { DutyTimer } from "@/components/duty-timer";
import { Button } from "@/components/ui/button";
import { formatDurationHuman } from "@/lib/duty";
import { ActionToast } from "@/components/action-toast";

export type DutyAdminEntry = {
  characterId: string;
  icName: string;
  rankName: string;
  rankLevel: number;
  onDuty: boolean;
  startedAt: string | null;
  last7DaysMs: number;
  last30DaysMs: number;
  manageable: boolean;
};

export function DutyAdminPanel({ entries }: { entries: DutyAdminEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nincs más aktív karakter az osztályon.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            <th className="py-2 pr-3">Karakter</th>
            <th className="px-3 py-2">Státusz</th>
            <th className="px-3 py-2">7 nap</th>
            <th className="px-3 py-2">30 nap</th>
            <th className="px-3 py-2 text-right">Művelet</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {entries.map((entry) => (
            <DutyAdminRow key={entry.characterId} entry={entry} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DutyAdminRow({ entry }: { entry: DutyAdminEntry }) {
  const [state, formAction, pending] = useActionState<DutyFormState, FormData>(
    entry.onDuty ? stopDutyForAction : startDutyForAction,
    null,
  );

  return (
    <tr className="align-top">
      <td className="py-3 pr-3">
        <ActionToast state={state} />
        <div className="font-semibold text-foreground">{entry.icName}</div>
        <div className="text-[11px] text-muted-foreground">
          {entry.rankName} · szint {entry.rankLevel}
        </div>
      </td>

      <td className="px-3 py-3">
        {entry.onDuty ? (
          <div>
            <span className="rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
              SZOLGÁLATBAN
            </span>
            {entry.startedAt ? (
              <DutyTimer
                startedAt={entry.startedAt}
                className="mt-1 block font-mono text-xs font-bold text-success tabular-nums"
              />
            ) : null}
          </div>
        ) : (
          <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            LEADVA
          </span>
        )}
      </td>

      <td className="px-3 py-3 font-mono text-xs text-secondary-foreground">
        {formatDurationHuman(entry.last7DaysMs)}
      </td>
      <td className="px-3 py-3 font-mono text-xs text-secondary-foreground">
        {formatDurationHuman(entry.last30DaysMs)}
      </td>

      <td className="px-3 py-3 text-right">
        {entry.manageable ? (
          <form action={formAction} className="inline-block space-y-1">
            <input type="hidden" name="characterId" value={entry.characterId} />
            <Button
              type="submit"
              variant={entry.onDuty ? "destructive" : "secondary"}
              size="xs"
              disabled={pending}
            >
              {pending ? "…" : entry.onDuty ? "Duty lezárása" : "Kidutyztatás"}
            </Button>

          </form>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            Nem kezelhető
          </span>
        )}
      </td>
    </tr>
  );
}
