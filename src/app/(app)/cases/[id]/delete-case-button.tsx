"use client";

import { useActionState } from "react";

import { deleteCaseAction, type CaseFormState } from "@/app/_actions/cases";
import { Button } from "@/components/ui/button";
import { ActionToast } from "@/components/action-toast";

export function DeleteCaseButton({
  caseId,
  caseNumber,
}: {
  caseId: string;
  caseNumber: string;
}) {
  const [state, formAction, pending] = useActionState<CaseFormState, FormData>(
    deleteCaseAction,
    null,
  );

  return (
    <form
      action={formAction}
      className="space-y-2"
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Biztosan véglegesen törlöd a(z) ${caseNumber} számú aktát? Ez a művelet nem vonható vissza.`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <ActionToast state={state} />
      <input type="hidden" name="caseId" value={caseId} />
      <Button type="submit" variant="destructive" size="sm" disabled={pending}>
        {pending ? "Törlés…" : "Akta törlése"}
      </Button>

    </form>
  );
}
