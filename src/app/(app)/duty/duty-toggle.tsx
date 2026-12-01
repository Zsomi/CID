"use client";

import { useActionState } from "react";

import {
  startDutyAction,
  stopDutyAction,
  type DutyFormState,
} from "@/app/_actions/duty";
import { Button } from "@/components/ui/button";
import { ActionToast } from "@/components/action-toast";

export function DutyToggle({ isOnDuty }: { isOnDuty: boolean }) {
  const [state, formAction, pending] = useActionState<DutyFormState, FormData>(
    isOnDuty ? stopDutyAction : startDutyAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-2">
      <ActionToast state={state} />
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className={
          isOnDuty
            ? "w-full bg-destructive text-white hover:bg-destructive/85 sm:w-auto"
            : "w-full bg-success text-white hover:bg-success/85 sm:w-auto"
        }
      >
        {pending
          ? "Feldolgozás…"
          : isOnDuty
            ? "Dutyból kilépés"
            : "Dutyba lépés"}
      </Button>

    </form>
  );
}
