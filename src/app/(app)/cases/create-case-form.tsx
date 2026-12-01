"use client";

import { useActionState, useEffect, useRef } from "react";

import { createCaseAction, type CaseFormState } from "@/app/_actions/cases";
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

export function CreateCaseForm() {
  const [state, formAction, pending] = useActionState<CaseFormState, FormData>(
    createCaseAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <ActionToast state={state} successFallback="Az akta rögzítve." />
      <div className="space-y-1.5">
        <Label htmlFor="title" className="field-label">
          Ügy megnevezése
        </Label>
        <Input
          id="title"
          name="title"
          required
          minLength={3}
          maxLength={120}
          placeholder="pl. Fegyveres rablás a Pillbox Hill-en"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="suspects" className="field-label">
          Gyanúsított(ak)
        </Label>
        <Input
          id="suspects"
          name="suspects"
          maxLength={300}
          placeholder="pl. John Doe, Jane Roe (ismeretlen)"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="priority" className="field-label">
          Prioritás
        </Label>
        <Select name="priority" defaultValue="NORMAL">
          <SelectTrigger id="priority" className="h-9 w-full bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NORMAL">Normál</SelectItem>
            <SelectItem value="HIGH">Kiemelt</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="details" className="field-label">
          Részletek / bizonyítékok
        </Label>
        <Textarea
          id="details"
          name="details"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          placeholder="Helyszín, időpont, tanúk, bizonyítékok, kapcsolódó ügyek…"
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Mentés…" : "Akta rögzítése"}
      </Button>
    </form>
  );
}
