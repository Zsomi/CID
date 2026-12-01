import { AccessDenied } from "@/components/access-denied";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

import { RankAssignForm } from "./rank-assign-form";

export const metadata = { title: "Rangok kiosztása" };

export default async function RanksPage() {
  const context = await requireCharacterContext();

  if (!context.permissions.includes("RANK_ASSIGN")) {
    return (
      <div>
        <PageHeader title="Rangok kiosztása" />
        <AccessDenied description="Rangot csak Chief Of CID és Detective Captain oszthat ki." />
      </div>
    );
  }

  const [characters, ranks] = await Promise.all([
    prisma.character.findMany({
      where: { archivedAt: null },
      include: { rank: true, user: { select: { name: true } } },
      orderBy: [{ rank: { level: "desc" } }, { icName: "asc" }],
    }),
    prisma.rank.findMany({ orderBy: { level: "desc" } }),
  ]);

  const actorLevel = context.character.rank.level;
  const highestRankLevel = ranks[0]?.level ?? actorLevel;
  const actorHasHighestRank = actorLevel === highestRankLevel;

  const rankCounts = new Map<string, number>();
  for (const character of characters) {
    rankCounts.set(
      character.rankId,
      (rankCounts.get(character.rankId) ?? 0) + 1,
    );
  }

  const targets = characters
    .filter(
      (character) =>
        character.id !== context.character.id &&
        character.rank.level < actorLevel,
    )
    .map((character) => ({
      id: character.id,
      label: `${character.icName} – ${character.rank.name}${
        character.user.name ? ` (DC: ${character.user.name})` : ""
      }`,
    }));

  const assignableRanks = ranks
    .filter(
      (rank) =>
        rank.level < actorLevel ||
        (actorHasHighestRank && rank.level === actorLevel),
    )
    .map((rank) => ({
      id: rank.id,
      label: `${rank.name} (szint ${rank.level})`,
    }));

  return (
    <div>
      <PageHeader
        title="Rangok kiosztása"
        description="Csak nálad alacsonyabb rangú karakternek oszthatsz rangot. A legmagasabb rangot csak a legmagasabb rangú vezető adhatja ki. Minden változás bekerül az audit naplóba."
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="panel h-fit p-5">
          <div className="panel-title">Rang kiosztása</div>
          <div className="mt-4">
            <RankAssignForm targets={targets} ranks={assignableRanks} />
          </div>
        </section>

        <div className="space-y-6">
          <section className="panel p-5">
            <div className="panel-title">Ranglétszám (aktív karakterek)</div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {ranks.map((rank) => (
                <div
                  key={rank.id}
                  className="rounded-md border border-border bg-secondary/30 px-3 py-2"
                >
                  <div className="text-[9px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    {rank.name}
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-foreground">
                    {rankCounts.get(rank.id) ?? 0}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    szint {rank.level}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Az aktív karakterek száma rangenként. Archivált karakterek nem
              számítanak.
            </p>
          </section>

          <section className="panel p-5">
            <div className="panel-title flex items-center justify-between">
              <span>Fennálló rangok</span>
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {characters.length} karakter
              </span>
            </div>

            <ul className="mt-2 divide-y divide-border">
              {characters.map((character) => (
                <li
                  key={character.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {character.icName}
                      </span>
                      {character.id === context.character.id ? (
                        <span className="rounded-full border border-cyan/40 bg-cyan/10 px-2 py-0.5 text-[10px] font-bold text-cyan-soft">
                          TE
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {character.user.name ?? "Discord fiók"}
                      {character.user.name ? ` · ${character.rank.name}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-soft">
                      {character.rank.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      szint {character.rank.level}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
