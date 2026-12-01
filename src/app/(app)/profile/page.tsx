import { CalendarDays, ShieldCheck, UserRound } from "lucide-react";

import { logoutAction } from "@/app/_actions/auth";
import { CidBadge } from "@/components/cid-badge";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { MAX_CHARACTERS_PER_USER } from "@/lib/character";
import { formatDateTimeHu } from "@/lib/duty";
import { PERMISSION_LABELS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

import { CharacterPanel } from "./character-panel";

export const metadata = { title: "Saját profil" };

export default async function ProfilePage() {
  const context = await requireCharacterContext();

  const user = await prisma.user.findUnique({
    where: { id: context.user.id },
    select: { createdAt: true, discordId: true },
  });

  return (
    <div>
      <PageHeader
        title="Saját profil"
        description="A fiókodhoz tartozó Discord-azonosító és IC karakterek."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="panel p-5">
          <div className="flex items-center gap-4">
            <CidBadge size="lg" />
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                {context.character.icName}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-full border border-cyan/40 bg-cyan/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-soft">
                  {context.character.rank.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  szint {context.character.rank.level}
                </span>
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <UserRound className="size-3.5" /> Discord
              </dt>
              <dd className="font-semibold text-foreground">
                {context.user.name ?? "ismeretlen"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="size-3.5" /> Discord ID
              </dt>
              <dd className="font-mono text-xs text-secondary-foreground">
                {user?.discordId ?? "–"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="size-3.5" /> Regisztrált
              </dt>
              <dd className="text-xs text-secondary-foreground">
                {user ? formatDateTimeHu(user.createdAt) : "–"}
              </dd>
            </div>
          </dl>

          <form action={logoutAction} className="mt-6">
            <Button
              type="submit"
              variant="outline"
              className="w-full border-border bg-secondary/40"
            >
              Kijelentkezés
            </Button>
          </form>
        </section>

        <div className="space-y-6">
          <section className="panel p-5">
            <div className="panel-title">Jogosultságok</div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {context.permissions.length > 0 ? (
                context.permissions.map((permission) => (
                  <span
                    key={permission}
                    className="rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-soft"
                  >
                    {PERMISSION_LABELS[permission]}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">
                  Nincs külön jogosultság.
                </span>
              )}
            </div>
          </section>

          <section className="panel p-5">
            <div className="panel-title flex items-center justify-between">
              <span>Karakter</span>
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {context.characters.length} / {MAX_CHARACTERS_PER_USER}
              </span>
            </div>
            <div className="mt-2">
              <CharacterPanel
                activeCharacterId={context.character.id}
                maxCharacters={MAX_CHARACTERS_PER_USER}
                characters={context.characters.map((character) => ({
                  id: character.id,
                  icName: character.icName,
                  rankName: character.rank.name,
                  rankLevel: character.rank.level,
                }))}
              />
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
