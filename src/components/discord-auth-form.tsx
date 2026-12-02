"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle } from "lucide-react";

import {
  loginAction,
  registerAction,
  type RegisterActionState,
} from "@/app/_actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AuthFields({ isLogin }: { isLogin: boolean }) {
  return (
    <>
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
          className="auth-input"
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
          className="auth-input"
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
          className="auth-input"
        />
      </div>
      {!isLogin ? (
        <div className="space-y-1.5">
          <Label htmlFor="passwordConfirm" className="field-label">
            Jelszó újra
          </Label>
          <Input
            id="passwordConfirm"
            name="passwordConfirm"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            placeholder="Jelszó újra"
            className="auth-input"
          />
        </div>
      ) : null}
    </>
  );
}

function AuthSubmitButton({
  mode,
  pending,
  success = false,
}: {
  mode: "login" | "register";
  pending: boolean;
  success?: boolean;
}) {
  const disabled = pending || success;
  const state = success ? "success" : pending ? "pending" : "idle";

  return (
    <motion.div
      className="w-full"
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
    >
      <Button
        type="submit"
        size="lg"
        className="relative w-full overflow-hidden shadow-none transition-[background-color,box-shadow] duration-200 hover:shadow-[0_8px_24px_rgba(39,199,240,0.16)]"
        disabled={disabled}
        aria-busy={pending}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={state}
            className="inline-flex items-center justify-center gap-2"
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            aria-live="polite"
          >
            {success ? (
              <>
                <motion.span
                  initial={{ scale: 0.75, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                  className="inline-flex text-emerald-300"
                >
                  <Check className="size-4" strokeWidth={3} />
                </motion.span>
                Sikeres regisztráció
              </>
            ) : pending ? (
              <>
                <motion.span
                  className="inline-flex"
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 0.85,
                    ease: "linear",
                    repeat: Infinity,
                  }}
                >
                  <LoaderCircle aria-hidden="true" className="size-4" />
                </motion.span>
                {mode === "login"
                  ? "Belépés folyamatban…"
                  : "Regisztráció folyamatban…"}
              </>
            ) : mode === "login" ? (
              "Belépés"
            ) : (
              "Regisztráció"
            )}
          </motion.span>
        </AnimatePresence>
      </Button>
    </motion.div>
  );
}

function LoginSubmitButton() {
  const { pending } = useFormStatus();
  return <AuthSubmitButton mode="login" pending={pending} />;
}

function LoginAuthForm({ hasError }: { hasError: boolean }) {
  const [shakeCount, setShakeCount] = useState(0);

  useEffect(() => {
    if (hasError) setShakeCount((count) => count + 1);
  }, [hasError]);

  return (
    <motion.form
      action={loginAction}
      className="mt-7 space-y-3"
      initial={{ opacity: 0, y: 8 }}
      animate={{
        opacity: 1,
        y: 0,
        x: shakeCount ? [0, -5, 5, -4, 4, 0] : 0,
      }}
      transition={{
        opacity: { duration: 0.4 },
        y: { duration: 0.4, ease: "easeOut" },
        x: { duration: 0.34, ease: "easeOut" },
      }}
    >
      <AuthFields isLogin />
      <LoginSubmitButton />
    </motion.form>
  );
}

function RegisterAuthForm({ hasError }: { hasError: boolean }) {
  const [state, formAction, pending] = useActionState<
    RegisterActionState,
    FormData
  >(registerAction, null);
  const [shakeCount, setShakeCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (hasError || state?.error) {
      setShakeCount((count) => count + 1);
    }
  }, [hasError, state]);

  useEffect(() => {
    if (!state?.success) return;

    const timeout = window.setTimeout(() => {
      router.replace("/dashboard?toast=registered");
    }, 650);

    return () => window.clearTimeout(timeout);
  }, [router, state?.success]);

  return (
    <motion.form
      action={formAction}
      className="mt-7 space-y-3"
      initial={{ opacity: 0, y: 8 }}
      animate={{
        opacity: 1,
        y: 0,
        x: shakeCount ? [0, -5, 5, -4, 4, 0] : 0,
      }}
      transition={{
        opacity: { duration: 0.4 },
        y: { duration: 0.4, ease: "easeOut" },
        x: { duration: 0.34, ease: "easeOut" },
      }}
      aria-busy={pending}
    >
      <fieldset
        disabled={pending || Boolean(state?.success)}
        className="space-y-3"
      >
        <AuthFields isLogin={false} />
      </fieldset>

      <AnimatePresence initial={false}>
        {state?.error ? (
          <motion.p
            key={state.error}
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-red-200"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {state.error}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <AuthSubmitButton
        mode="register"
        pending={pending}
        success={Boolean(state?.success)}
      />
    </motion.form>
  );
}

export function DiscordAuthForm({
  mode,
  hasError = false,
}: {
  mode: "login" | "register";
  hasError?: boolean;
}) {
  return mode === "login" ? (
    <LoginAuthForm hasError={hasError} />
  ) : (
    <RegisterAuthForm hasError={hasError} />
  );
}
