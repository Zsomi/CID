"use client";

import { useActionState, useEffect, useRef } from "react";

import { addCaseNoteAction, type CaseFormState } from "@/app/_actions/cases";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ActionToast } from "@/components/action-toast";

export function AddCaseNoteForm({ caseId }: { caseId: string }) {
  const [state, formAction, pending] = useActionState<CaseFormState, FormData>(
    addCaseNoteAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <ActionToast state={state} />
      <input type="hidden" name="caseId" value={caseId} />

      <div className="space-y-1.5">
        <Label htmlFor="note-body" className="field-label">
          Megjegyzés
        </Label>
        <Textarea
          id="note-body"
          name="body"
          required
          minLength={3}
          maxLength={5000}
          rows={4}
          placeholder="Új információ, tanúvallomás, következő lépés…"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="note-evidence" className="field-label">
          Bizonyíték-link (opcionális)
        </Label>
        <Input
          id="note-evidence"
          name="evidenceUrl"
          type="url"
          maxLength={500}
          placeholder="https://…"
        />
      </div>


      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Mentés…" : "Megjegyzés hozzáadása"}
      </Button>
    </form>
  );
}
