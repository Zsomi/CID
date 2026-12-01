"use client";

import { useActionState } from "react";

import { updateCaseAction, type CaseFormState } from "@/app/_actions/cases";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ActionToast } from "@/components/action-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CaseDefaults = {
  title: string;
  suspects: string;
  priority: "NORMAL" | "HIGH";
  status: "OPEN" | "IN_PROGRESS" | "CLOSED";
  details: string;
};

export function EditCaseForm({
  caseId,
  defaults,
}: {
  caseId: string;
  defaults: CaseDefaults;
}) {
  const [state, formAction, pending] = useActionState<CaseFormState, FormData>(
    updateCaseAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <ActionToast state={state} />
      <input type="hidden" name="caseId" value={caseId} />

      <div className="space-y-1.5">
        <Label htmlFor="edit-title" className="field-label">
          Ügy megnevezése
        </Label>
        <Input
          id="edit-title"
          name="title"
          required
          minLength={3}
          maxLength={120}
          defaultValue={defaults.title}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-suspects" className="field-label">
          Gyanúsított(ak)
        </Label>
        <Input
          id="edit-suspects"
          name="suspects"
          maxLength={300}
          defaultValue={defaults.suspects}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-priority" className="field-label">
            Prioritás
          </Label>
          <Select name="priority" defaultValue={defaults.priority}>
            <SelectTrigger id="edit-priority" className="h-9 w-full bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NORMAL">Normál</SelectItem>
              <SelectItem value="HIGH">Kiemelt</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-status" className="field-label">
            Státusz
          </Label>
          <Select name="status" defaultValue={defaults.status}>
            <SelectTrigger id="edit-status" className="h-9 w-full bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OPEN">Nyitott</SelectItem>
              <SelectItem value="IN_PROGRESS">Folyamatban</SelectItem>
              <SelectItem value="CLOSED">Lezárt</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-details" className="field-label">
          Részletek / bizonyítékok
        </Label>
        <Textarea
          id="edit-details"
          name="details"
          required
          minLength={10}
          maxLength={5000}
          rows={8}
          defaultValue={defaults.details}
        />
      </div>


      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Mentés…" : "Módosítások mentése"}
      </Button>
    </form>
  );
}
