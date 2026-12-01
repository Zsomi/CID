"use server";

import { revalidatePath } from "next/cache";

import { authorizeAction } from "@/lib/authorization";
import { canAssignRank, rankChangeErrorMessage } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { rankAssignSchema } from "@/lib/validations/rank";

export type RankFormState = {
  ok?: boolean;
  error?: string;
  message?: string;
} | null;

export async function assignRankAction(
  _previousState: RankFormState,
  formData: FormData,
): Promise<RankFormState> {
  const authorization = await authorizeAction("RANK_ASSIGN");
  if (!authorization.ok) return { error: authorization.error };

  const parsed = rankAssignSchema.safeParse({
    targetCharacterId: formData.get("targetCharacterId"),
    rankId: formData.get("rankId"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Érvénytelen kérés.",
    };
  }

  const { character } = authorization.context;
  const { targetCharacterId, rankId } = parsed.data;

  const target = await prisma.character.findUnique({
    where: { id: targetCharacterId },
    include: { rank: true },
  });

  if (!target || target.archivedAt) {
    return { error: "A kiválasztott karakter nem található." };
  }

  const nextRank = await prisma.rank.findUnique({ where: { id: rankId } });

  if (!nextRank) {
    return { error: "A kiválasztott rang nem található." };
  }

  if (target.rankId === nextRank.id) {
    return { error: `${target.icName} már ezt a rangot viseli.` };
  }

  const highestRank = await prisma.rank.findFirst({
    orderBy: { level: "desc" },
    select: { level: true },
  });
  const mayAssignHighestRank =
    highestRank?.level === character.rank.level &&
    nextRank.level === character.rank.level;

  const check = canAssignRank(
    { characterId: character.id, rank: character.rank },
    { characterId: target.id, rank: target.rank },
    nextRank,
    mayAssignHighestRank,
  );

  if (!check.ok) {
    return { error: rankChangeErrorMessage(check.reason) };
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.character.update({
      where: { id: target.id },
      data: { rankId: nextRank.id },
    });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "RANK_ASSIGNED",
        entityType: "Character",
        entityId: target.id,
        metadata: {
          character: target.icName,
          fromRank: target.rank.name,
          toRank: nextRank.name,
        },
      },
    });
  });

  revalidatePath("/ranks");
  revalidatePath("/dashboard");
  revalidatePath("/audit");

  return {
    ok: true,
    message: `${target.icName} új rangja: ${nextRank.name}.`,
  };
}
