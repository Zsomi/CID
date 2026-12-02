import { CheckCircle2, ShieldCheck, Users } from "lucide-react";

import {
  AuthAmbientBackground,
  AuthBadgeHover,
  AuthEnter,
  AuthListItem,
  AuthMotionProvider,
} from "@/components/auth-motion";
import { CidBadge } from "@/components/cid-badge";
import { DiscordAuthForm } from "@/components/discord-auth-form";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ToastNotice } from "@/components/action-toast";
import { prisma } from "@/lib/prisma";

const FEATURES = [
  {
    icon: Users,
    title: "Közös nyilvántartás",
    text: "Minden akta, duty és rang egy adatbázisban, minden eszközön ugyanaz.",
  },
  {
    icon: ShieldCheck,
    title: "Szerveroldali jogosultság",
    text: "A rangok jogaikat a szerver ellenőrzi, a kliens nem tudja átírni.",
  },
  {
    icon: CheckCircle2,
    title: "Hiteles szolgálati idő",
    text: "A duty a szerver idejéből számol, nem a böngésző órájából.",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; toast?: string }>;
}) {
  const session = await auth();
  const { error, toast: toastKey } = await searchParams;
  if (session?.user?.id) {
    const character = await prisma.character.findFirst({
      where: { userId: session.user.id, archivedAt: null, isActive: true },
      select: { id: true },
    });
    if (character) redirect("/dashboard");
  }

  const errorMessage =
    error === "missing-character"
      ? "A FiveM-ben használt IC-névvel lépj be; a CID-profilodat automatikusan összekapcsoljuk."
      : error
        ? "A megadott adatok nem megfelelőek."
        : undefined;

  return (
    <AuthMotionProvider>
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
        <AuthAmbientBackground />

        <AuthEnter className="relative w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-card/85 shadow-2xl backdrop-blur">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <AuthEnter
              delay={0.06}
              className="border-b border-border p-8 md:border-r md:border-b-0 md:p-10"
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
                A nyomozati osztály közös rendszere
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Akták, szolgálati idő és rangnyilvántartás egy helyen. Lépj be a
                DC-neveddel, IC-neveddel és jelszavaddal.
              </p>

              <div className="mt-8 space-y-4">
                {FEATURES.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <AuthListItem
                      key={feature.title}
                      index={index}
                      className="flex gap-3"
                    >
                      <span className="auth-list-icon mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-cyan/30 bg-cyan/10 text-cyan">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <div className="text-sm font-bold text-foreground">
                          {feature.title}
                        </div>
                        <div className="text-xs leading-relaxed text-muted-foreground">
                          {feature.text}
                        </div>
                      </div>
                    </AuthListItem>
                  );
                })}
              </div>
            </AuthEnter>

            <AuthEnter
              delay={0.12}
              className="flex flex-col justify-center p-8 md:p-10"
            >
              <div className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                Belépés
              </div>
              <h2 className="mt-2 text-xl font-extrabold text-foreground">
                Fiókadatok
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Add meg a regisztrációkor használt DC-nevet, IC-nevet és
                jelszót.
              </p>

              <ToastNotice
                error={errorMessage}
                success={
                  toastKey === "logout" ? "Sikeres kijelentkezés." : undefined
                }
                clearQuery="toast"
              />
              <DiscordAuthForm mode="login" hasError={Boolean(errorMessage)} />

              <p className="mt-6 text-[11px] leading-relaxed text-muted-foreground">
                Még nincs CID-fiókod?{" "}
                <a
                  href="/register"
                  className="font-semibold text-cyan hover:underline"
                >
                  CID-fiók regisztráció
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
