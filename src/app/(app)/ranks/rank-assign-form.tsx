"use client";

import { useActionState } from "react";

import { assignRankAction, type RankFormState } from "@/app/_actions/ranks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ActionToast } from "@/components/action-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = { id: string; label: string };

export function RankAssignForm({
  targets,
  ranks,
}: {
  targets: Option[];
  ranks: Option[];
}) {
  const [state, formAction, pending] = useActionState<RankFormState, FormData>(
    assignRankAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionToast state={state} />
      <div className="space-y-1.5">
        <Label htmlFor="targetCharacterId" className="field-label">
          Cél fiók / karakter
        </Label>
        <Select
          name="targetCharacterId"
          required
          items={targets.map(({ id, label }) => ({ value: id, label }))}
        >
          <SelectTrigger id="targetCharacterId" className="h-9 w-full bg-background">
            <SelectValue placeholder="Válassz karaktert…" />
          </SelectTrigger>
          <SelectContent>
          {targets.map((target) => (
            <SelectItem key={target.id} value={target.id}>
              {target.label}
            </SelectItem>
          ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rankId" className="field-label">
          Új rang
        </Label>
        <Select
          name="rankId"
          required
          items={ranks.map(({ id, label }) => ({ value: id, label }))}
        >
          <SelectTrigger id="rankId" className="h-9 w-full bg-background">
            <SelectValue placeholder="Válassz rangot…" />
          </SelectTrigger>
          <SelectContent>
          {ranks.map((rank) => (
            <SelectItem key={rank.id} value={rank.id}>
              {rank.label}
            </SelectItem>
          ))}
          </SelectContent>
        </Select>
      </div>

      {targets.length === 0 || ranks.length === 0 ? (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Nincs olyan karakter vagy rang, amit a rangod alapján módosíthatsz.
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={pending || targets.length === 0 || ranks.length === 0}
      >
        {pending ? "Kiosztás…" : "Rang kiosztása"}
      </Button>
    </form>
  );
}
