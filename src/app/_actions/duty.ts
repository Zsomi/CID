"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { authorizeAction } from "@/lib/authorization";
import { canManageDutyFor } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type DutyFormState = { error?: string; success?: string } | null;

export async function startDutyAction(
  _previousState: DutyFormState,
  _formData: FormData,
): Promise<DutyFormState> {
  const authorization = await authorizeAction("DUTY_SELF");
  if (!authorization.ok) return { error: authorization.error };

  const { character } = authorization.context;

  const openSession = await prisma.dutySession.findFirst({
    where: { characterId: character.id, endedAt: null },
    select: { id: true },
  });

  if (openSession) {
    return { error: "Már szolgálatban vagy." };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const session = await transaction.dutySession.create({
        data: {
          characterId: character.id,
          startedAt: new Date(),
        },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "DUTY_STARTED",
          entityType: "DutySession",
          entityId: session.id,
          metadata: { startedAt: session.startedAt.toISOString() },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Már szolgálatban vagy." };
    }
    console.error("[duty] Indítás sikertelen:", error);
    return { error: "A duty indítása nem sikerült." };
  }

  revalidatePath("/duty");
  revalidatePath("/dashboard");

  return { success: "Szolgálat megkezdve." };
}

export async function stopDutyAction(
  _previousState: DutyFormState,
  _formData: FormData,
): Promise<DutyFormState> {
  const authorization = await authorizeAction("DUTY_SELF");
  if (!authorization.ok) return { error: authorization.error };

  const { character } = authorization.context;

  const openSession = await prisma.dutySession.findFirst({
    where: { characterId: character.id, endedAt: null },
  });

  if (!openSession) {
    return { error: "Jelenleg nem vagy szolgálatban." };
  }

  const endedAt = new Date();
  const durationMs = Math.max(
    0,
    endedAt.getTime() - openSession.startedAt.getTime(),
  );

  await prisma.$transaction(async (transaction) => {
    await transaction.dutySession.update({
      where: { id: openSession.id },
      data: {
        endedAt,
        closeReason: "SELF",
      },
    });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "DUTY_CLOSED",
        entityType: "DutySession",
        entityId: openSession.id,
        metadata: {
          endedAt: endedAt.toISOString(),
          durationMs,
          reason: "SELF",
        },
      },
    });
  });

  revalidatePath("/duty");
  revalidatePath("/dashboard");

  return { success: "Szolgálat lezárva." };
}

export async function startDutyForAction(
  _previousState: DutyFormState,
  formData: FormData,
): Promise<DutyFormState> {
  const authorization = await authorizeAction("DUTY_MANAGE_OTHERS");
  if (!authorization.ok) return { error: authorization.error };

  const characterId = String(formData.get("characterId") ?? "");
  if (!characterId) return { error: "Hiányzó karakter." };

  const target = await prisma.character.findUnique({
    where: { id: characterId },
    include: { rank: true },
  });

  if (!target || target.archivedAt || !target.isActive) {
    return { error: "A kiválasztott karakter nem található." };
  }

  const { character } = authorization.context;

  if (
    !canManageDutyFor(
      { characterId: character.id, rank: character.rank },
      { characterId: target.id, rank: target.rank },
    )
  ) {
    return {
      error: "Csak nálad alacsonyabb rangú karaktert dutyztathatsz ki.",
    };
  }

  const openSession = await prisma.dutySession.findFirst({
    where: { characterId: target.id, endedAt: null },
    select: { id: true },
  });

  if (openSession) {
    return { error: `${target.icName} már szolgálatban van.` };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const session = await transaction.dutySession.create({
        data: { characterId: target.id, startedAt: new Date() },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "DUTY_STARTED",
          entityType: "DutySession",
          entityId: session.id,
          metadata: {
            startedAt: session.startedAt.toISOString(),
            forCharacterId: target.id,
            forCharacter: target.icName,
            byLeader: true,
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: `${target.icName} már szolgálatban van.` };
    }
    console.error("[duty] Vezetői indítás sikertelen:", error);
    return { error: "A duty indítása nem sikerült." };
  }

  revalidatePath("/duty");
  revalidatePath("/dashboard");

  return { success: `${target.icName} szolgálatba állítva.` };
}

export async function stopDutyForAction(
  _previousState: DutyFormState,
  formData: FormData,
): Promise<DutyFormState> {
  const authorization = await authorizeAction("DUTY_MANAGE_OTHERS");
  if (!authorization.ok) return { error: authorization.error };

  const characterId = String(formData.get("characterId") ?? "");
  if (!characterId) return { error: "Hiányzó karakter." };

  const target = await prisma.character.findUnique({
    where: { id: characterId },
    include: { rank: true },
  });

  if (!target || target.archivedAt || !target.isActive) {
    return { error: "A kiválasztott karakter nem található." };
  }

  const { character } = authorization.context;

  if (
    !canManageDutyFor(
      { characterId: character.id, rank: character.rank },
      { characterId: target.id, rank: target.rank },
    )
  ) {
    return {
      error: "Csak nálad alacsonyabb rangú karakter duty-ját zárhatod le.",
    };
  }

  const openSession = await prisma.dutySession.findFirst({
    where: { characterId: target.id, endedAt: null },
  });

  if (!openSession) {
    return { error: `${target.icName} jelenleg nincs szolgálatban.` };
  }

  const endedAt = new Date();
  const durationMs = Math.max(
    0,
    endedAt.getTime() - openSession.startedAt.getTime(),
  );

  await prisma.$transaction(async (transaction) => {
    const closed = await transaction.dutySession.updateMany({
      where: { id: openSession.id, endedAt: null },
      data: {
        endedAt,
        closeReason: "LEADER",
        closedById: character.id,
      },
    });

    if (closed.count === 0) return;

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "DUTY_CLOSED",
        entityType: "DutySession",
        entityId: openSession.id,
        metadata: {
          endedAt: endedAt.toISOString(),
          durationMs,
          reason: "LEADER",
          forCharacterId: target.id,
          forCharacter: target.icName,
        },
      },
    });
  });

  revalidatePath("/duty");
  revalidatePath("/dashboard");

  return { success: `${target.icName} szolgálata lezárva.` };
}
