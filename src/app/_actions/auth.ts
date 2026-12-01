"use server";

import { signIn, signOut } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { RANK_NAMES } from "@/lib/ranks";
import { characterCreateSchema } from "@/lib/validations/character";
import { bootstrapOwnerForUser } from "@/lib/owner";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { Prisma } from "@/generated/prisma/client";

export async function registerAction(formData: FormData) {
  const discordName = String(formData.get("discordName") ?? "").trim();
  const icName = String(formData.get("icName") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const parsedCharacter = characterCreateSchema.safeParse({ icName });

  if (discordName.length < 3 || discordName.length > 32)
    redirect("/register?error=invalid");
  if (!parsedCharacter.success) redirect("/register?error=invalid");
  if (
    password.length < 8 ||
    password.length > 128 ||
    password !== passwordConfirm
  ) {
    redirect("/register?error=password");
  }

  const normalizedDiscordName = discordName.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { discordId: normalizedDiscordName },
    select: { id: true, characters: { select: { id: true } } },
  });
  if (existingUser?.characters.length) redirect("/register?error=exists");

  const probationary = await prisma.rank.findUnique({
    where: { name: RANK_NAMES.PROBATIONARY },
    select: { id: true },
  });
  if (!probationary) redirect("/register?error=setup");

  let user;
  try {
    const passwordHash = await hashPassword(password);
    user = await prisma.$transaction(async (transaction) => {
      const account = existingUser
        ? await transaction.user.update({
            where: { id: existingUser.id },
            data: { name: discordName, passwordHash },
          })
        : await transaction.user.create({
            data: {
              discordId: normalizedDiscordName,
              name: discordName,
              passwordHash,
            },
          });

      const character = await transaction.character.create({
        data: {
          userId: account.id,
          icName: parsedCharacter.data.icName,
          rankId: probationary.id,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "CHARACTER_CREATED",
          entityType: "Character",
          entityId: character.id,
          metadata: {
            icName: parsedCharacter.data.icName,
            rank: RANK_NAMES.PROBATIONARY,
          },
        },
      });

      return account;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      redirect("/register?error=exists");
    }
    console.error("[auth] Registration account creation failed", error);
    redirect("/register?error=internal");
  }

  try {
    await bootstrapOwnerForUser(user.id, normalizedDiscordName);
  } catch (error) {
    console.error("[auth] Registration setup failed", error);
    redirect("/register?error=internal");
  }
  await signIn("credentials", {
    redirectTo: "/dashboard?toast=registered",
    discordName: normalizedDiscordName,
    icName: parsedCharacter.data.icName,
    password,
  });
}

export async function loginAction(formData: FormData) {
  const discordName = String(formData.get("discordName") ?? "")
    .trim()
    .toLowerCase();
  const icName = String(formData.get("icName") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  try {
    await signIn("credentials", {
      redirectTo: "/dashboard?toast=login",
      discordName,
      icName,
      password,
    });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=credentials");
    throw error;
  }
  redirect("/dashboard");
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login?toast=logout" });
}
