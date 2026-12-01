import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Prisma } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const ACTIVE_CHARACTER_COOKIE = "cid_active_character";

export type SessionCharacter = Prisma.CharacterGetPayload<{
  include: { rank: true };
}>;

export type SessionContext = {
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  character: SessionCharacter | null;
  characters: SessionCharacter[];
  permissions: Permission[];
};

function permissionsOf(character: SessionCharacter | null): Permission[] {
  return (character?.rank.permissions ?? []) as Permission[];
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const characters = await prisma.character.findMany({
    where: { userId: session.user.id, archivedAt: null },
    include: { rank: true },
    orderBy: { createdAt: "asc" },
  });

  const cookieStore = await cookies();
  const requestedId = cookieStore.get(ACTIVE_CHARACTER_COOKIE)?.value;
  const activeCharacters = characters.filter((item) => item.isActive);
  const character =
    activeCharacters.find((item) => item.id === requestedId) ??
    activeCharacters[0] ??
    null;

  return {
    user: {
      id: session.user.id,
      name: session.user.name ?? null,
      image: session.user.image ?? null,
    },
    character,
    characters,
    permissions: permissionsOf(character),
  };
}

export async function requireSessionContext(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  return context;
}

export async function requireCharacterContext(): Promise<
  SessionContext & { character: SessionCharacter }
> {
  const context = await requireSessionContext();
  if (!context.character) redirect("/login?error=missing-character");
  return context as SessionContext & { character: SessionCharacter };
}
