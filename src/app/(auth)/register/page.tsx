import { redirect } from "next/navigation";

import {
  AuthAmbientBackground,
  AuthBadgeHover,
  AuthEnter,
  AuthListItem,
  AuthMotionProvider,
} from "@/components/auth-motion";
import { DiscordAuthForm } from "@/components/discord-auth-form";
import { CidBadge } from "@/components/cid-badge";
import { auth } from "@/lib/auth";
import { BadgeCheck, ClipboardList, UserRound } from "lucide-react";
import { ToastNotice } from "@/components/action-toast";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Regisztráció" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user?.id) {
    const character = await prisma.character.findFirst({
      where: { userId: session.user.id, archivedAt: null, isActive: true },
      select: { id: true },
    });
    if (character) redirect("/dashboard");
  }
  const { error } = await searchParams;
  const errorMessage =
    error === "exists"
      ? "Ezzel a DC névvel már létezik fiók."
      : error === "password"
        ? "A jelszónak legalább 8 karakteresnek kell lennie, és a két jelszónak egyeznie kell."
        : error === "setup"
          ? "A regisztráció jelenleg nem érhető el. Kérd a vezetőség segítségét."
          : error === "internal"
            ? "A regisztráció nem sikerült technikai hiba miatt. Próbáld újra később."
            : error
              ? "Ellenőrizd a megadott adatokat."
              : undefined;

  return (
    <AuthMotionProvider>
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
        <AuthAmbientBackground />

        <AuthEnter className="relative w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-card/85 shadow-2xl backdrop-blur">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <AuthEnter
              delay={0.06}
              className="order-2 border-b border-border p-6 md:order-1 md:border-r md:border-b-0 md:p-10"
            >
              <div className="flex items-center gap-4">
                <AuthBadgeHover>
                  <CidBadge size="lg" />
                </AuthBadgeHover>
                <div>
                  <div className="text-3xl font-extrabold tracking-tight text-white">
                    CID
                  </div>
                  <div className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                    Criminal Investigation Division
                    <br />
                    Nyomozati rendszer
                  </div>
                </div>
              </div>

              <h1 className="mt-8 text-2xl font-extrabold text-foreground">
                Új CID fiók
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Hozz létre CID-fiókot a DC-neveddel, az IC-karaktered nevével és
                egy jelszóval.
              </p>

              <div className="mt-7 space-y-4">
                <AuthListItem index={0} className="flex gap-3">
                  <span className="auth-list-icon mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-cyan/30 bg-cyan/10 text-cyan">
                    <UserRound className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Saját CID-fiók
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      A DC-neveddel azonosítjuk a fiókodat.
                    </p>
                  </div>
                </AuthListItem>
                <AuthListItem index={1} className="flex gap-3">
                  <span className="auth-list-icon mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-cyan/30 bg-cyan/10 text-cyan">
                    <ClipboardList className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">IC Név</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Az IC-neved jelenik meg az aktákon és a szolgálati
                      naplóban.
                    </p>
                  </div>
                </AuthListItem>
                <AuthListItem index={2} className="flex gap-3">
                  <span className="auth-list-icon mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-cyan/30 bg-cyan/10 text-cyan">
                    <BadgeCheck className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Kezdő rang
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      A fiók Probationary Detective ranggal indul.
                    </p>
                  </div>
                </AuthListItem>
              </div>
            </AuthEnter>

            <AuthEnter
              delay={0.12}
              className="flex flex-col justify-center p-6 md:order-2 md:p-10"
            >
              <div className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                Regisztráció
              </div>
              <h2 className="mt-2 text-xl font-extrabold text-foreground">
                Fiókadatok
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                A regisztráció után automatikusan beléptetünk, és létrehozzuk a
                CID-profilodat.
              </p>

              <ToastNotice error={errorMessage} />
              <DiscordAuthForm
                mode="register"
                hasError={Boolean(errorMessage)}
              />

              <p className="mt-6 text-[11px] leading-relaxed text-muted-foreground">
                Már van CID fiókod?{" "}
                <a
                  href="/login"
                  className="font-semibold text-cyan hover:underline"
                >
                  itt lépj be
                </a>
                .
              </p>
            </AuthEnter>
          </div>
        </AuthEnter>
      </div>
    </AuthMotionProvider>
  );
}
