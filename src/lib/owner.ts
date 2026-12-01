import { prisma } from "@/lib/prisma";
import { RANK_NAMES } from "@/lib/ranks";

/**
 * Az OWNER_DISCORD_ID első belépésekor (vagy ha a seed nem futott le)
 * gondoskodik arról, hogy a tulajdonos Chief Of CID karaktert kapjon.
 */
export async function bootstrapOwnerForUser(userId: string, discordId: string) {
  const ownerDiscordId = process.env.OWNER_DISCORD_ID?.trim();
  if (!ownerDiscordId || ownerDiscordId !== discordId) return;

  const chiefRank = await prisma.rank.findUnique({
    where: { name: RANK_NAMES.CHIEF },
  });
  if (!chiefRank) {
    console.warn(
      "[owner] A Chief Of CID rang nem található. Futtasd: npm run db:seed",
    );
    return;
  }

  const existing = await prisma.character.findFirst({ where: { userId } });

  if (existing) {
    if (existing.rankId !== chiefRank.id) {
      await prisma.character.update({
        where: { id: existing.id },
        data: { rankId: chiefRank.id },
      });
    }
    return;
  }

  const icName = process.env.OWNER_IC_NAME?.trim() || "CID Owner";

  await prisma.character.create({
    data: {
      userId,
      icName,
      rankId: chiefRank.id,
    },
  });
}
