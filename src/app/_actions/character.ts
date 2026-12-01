"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { auth } from "@/lib/auth";
import { MAX_CHARACTERS_PER_USER } from "@/lib/character";
import { prisma } from "@/lib/prisma";
import { RANK_NAMES } from "@/lib/ranks";
import { ACTIVE_CHARACTER_COOKIE } from "@/lib/session";
import { characterCreateSchema } from "@/lib/validations/character";

export type CharacterFormState = {
  ok?: boolean;
  error?: string;
  message?: string;
} | null;

const CHARACTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

async function setActiveCharacter(characterId: string | null) {
  const store = await cookies();

  if (!characterId) {
    store.delete(ACTIVE_CHARACTER_COOKIE);
    return;
  }

  store.set(ACTIVE_CHARACTER_COOKIE, characterId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CHARACTER_COOKIE_MAX_AGE,
  });
}

async function currentUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

async function createCharacter(
  userId: string,
  icName: string,
): Promise<CharacterFormState> {
  const count = await prisma.character.count({
    where: { userId, archivedAt: null },
  });

  if (count >= MAX_CHARACTERS_PER_USER) {
    return {
      error: `Egy fiókhoz legfeljebb ${MAX_CHARACTERS_PER_USER} IC karakter tartozhat.`,
    };
  }

  const probationary = await prisma.rank.findUnique({
    where: { name: RANK_NAMES.PROBATIONARY },
    select: { id: true },
  });

  if (!probationary) {
    return {
      error:
        "A Probationary Detective rang hiányzik az adatbázisból. Futtasd: npm run db:seed",
    };
  }

  try {
    const character = await prisma.$transaction(async (transaction) => {
      const created = await transaction.character.create({
        data: {
          userId,
          icName,
          rankId: probationary.id,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: created.id,
          action: "CHARACTER_CREATED",
          entityType: "Character",
          entityId: created.id,
          metadata: { icName, rank: RANK_NAMES.PROBATIONARY },
        },
      });

      return created;
    });

    await setActiveCharacter(character.id);
  } catch {
    return {
      error: "Ezzel az IC névvel már létezik karakter a fiókodban.",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createAdditionalCharacterAction(
  _previousState: CharacterFormState,
  formData: FormData,
): Promise<CharacterFormState> {
  const userId = await currentUserId();

  const parsed = characterCreateSchema.safeParse({
    icName: formData.get("icName"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Érvénytelen IC név.",
    };
  }

  const result = await createCharacter(userId, parsed.data.icName);
  if (!result?.ok) return result;

  revalidatePath("/profile");
  return { ok: true, message: "Az új karakter létrejött és aktívvá vált." };
}

export async function switchCharacterAction(formData: FormData) {
  const userId = await currentUserId();
  const characterId = String(formData.get("characterId") ?? "");

  const character = await prisma.character.findFirst({
    where: {
      id: characterId,
      userId,
      isActive: true,
      archivedAt: null,
    },
    select: { id: true },
  });

  if (!character) redirect("/profile");

  await setActiveCharacter(character.id);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

