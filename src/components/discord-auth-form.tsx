"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

import { loginAction, registerAction } from "@/app/_actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AuthSubmitButton({ mode }: { mode: "login" | "register" }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
          {mode === "login" ? "Belépés…" : "Fiók létrehozása…"}
        </>
      ) : mode === "login" ? (
        "Belépés"
      ) : (
        "Regisztráció"
      )}
    </Button>
  );
}

export function DiscordAuthForm({
  mode,
}: {
  mode: "login" | "register";
}) {
  const isLogin = mode === "login";

  return (
    <form
      action={isLogin ? loginAction : registerAction}
      className="mt-7 space-y-3"
    >
      <div className="space-y-1.5">
        <Label htmlFor="discordName" className="field-label">
          DC név
        </Label>
        <Input
          id="discordName"
          name="discordName"
          required
          minLength={3}
          maxLength={32}
          autoComplete="username"
          placeholder="Felhasználónév"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="icName" className="field-label">
          IC Név
        </Label>
        <Input
          id="icName"
          name="icName"
          required
          minLength={3}
          maxLength={60}
          autoComplete="off"
          placeholder="IC Név"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password" className="field-label">
          Jelszó
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete={isLogin ? "current-password" : "new-password"}
          placeholder="Jelszó"
        />
      </div>
      {!isLogin ? (
        <div className="space-y-1.5">
          <Label htmlFor="passwordConfirm" className="field-label">
            Jelszó Újra
          </Label>
          <Input
            id="passwordConfirm"
            name="passwordConfirm"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            placeholder="Jelszó Újra"
          />
        </div>
      ) : null}

      <AuthSubmitButton mode={mode} />
    </form>
  );
}
