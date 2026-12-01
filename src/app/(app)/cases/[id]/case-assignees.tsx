"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";

import {
  assignCaseAction,
  unassignCaseAction,
  type CaseFormState,
} from "@/app/_actions/cases";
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

type Assignee = {
  characterId: string;
  icName: string;
  rankName: string;
};

type Candidate = { id: string; label: string };

export function CaseAssignees({
  caseId,
  assignees,
  candidates,
  canEdit,
}: {
  caseId: string;
  assignees: Assignee[];
  candidates: Candidate[];
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState<CaseFormState, FormData>(
    assignCaseAction,
    null,
  );

  return (
    <div className="space-y-4">
      <ActionToast state={state} />
      {assignees.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Még nincs hozzárendelt nyomozó.
        </p>
      ) : (
        <ul className="space-y-2">
          {assignees.map((assignee) => (
            <li
              key={assignee.characterId}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/30 px-3 py-2"
            >
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {assignee.icName}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {assignee.rankName}
                </div>
              </div>

              {canEdit ? (
                <form
                  action={unassignCaseAction}
                  onSubmit={(event) => {
                    if (
                      !window.confirm(
                        `${assignee.icName} eltávolítása az aktáról?`,
                      )
                    ) {
                      event.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="caseId" value={caseId} />
                  <input
                    type="hidden"
                    name="characterId"
                    value={assignee.characterId}
                  />
                  <Button type="submit" variant="ghost" size="xs">
                    Eltávolítás
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {canEdit && candidates.length > 0 ? (
        <form
          action={formAction}
          className="space-y-2 border-t border-border pt-3"
        >
          <input type="hidden" name="caseId" value={caseId} />
          <Label htmlFor="assignee" className="field-label">
            Nyomozó hozzárendelése
          </Label>
          <div className="flex gap-2">
            <Select name="characterId" required>
              <SelectTrigger id="assignee" className="h-9 min-w-0 flex-1 bg-background">
                <SelectValue placeholder="Válassz karaktert…" />
              </SelectTrigger>
              <SelectContent>
              {candidates.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  {candidate.label}
                </SelectItem>
              ))}
              </SelectContent>
            </Select>
            <Button type="submit" size="sm" disabled={pending}>
              <UserPlus className="size-3.5" />
              {pending ? "…" : "Hozzáadás"}
            </Button>
          </div>
        </form>
      ) : null}

      {canEdit && candidates.length === 0 && assignees.length > 0 ? (
        <p className="text-[11px] text-muted-foreground">
          Minden aktív karakter hozzá van rendelve.
        </p>
      ) : null}

    </div>
  );
}
