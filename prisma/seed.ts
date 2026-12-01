import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { normalizePostgresConnectionString } from "../src/lib/database-url";

import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_RANKS, RANK_NAMES } from "../src/lib/ranks";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Hiányzó DATABASE_URL. Indítsd el a helyi adatbázist (`npm run db:start`), " +
      "vagy állítsd be a .env fájlban.",
  );
}

const connectionString = normalizePostgresConnectionString(databaseUrl);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function seedRanks() {
  for (const definition of DEFAULT_RANKS) {
    await prisma.rank.upsert({
      where: { name: definition.name },
      create: {
        name: definition.name,
        level: definition.level,
        permissions: definition.permissions,
        isSystem: definition.isSystem,
      },
      // A rendszerrangok jogosultságait a seed tartja karban; a nevet nem
      // írjuk át, mert arra hivatkozhat a UI és az audit is.
      update: {
        level: definition.level,
        permissions: definition.permissions,
        isSystem: definition.isSystem,
      },
    });
  }
  console.log(`✔ ${DEFAULT_RANKS.length} rendszerrang szinkronizálva.`);
}

async function seedOwner() {
  const discordId = process.env.OWNER_DISCORD_ID?.trim();
  if (!discordId) {
    console.log(
      "· OWNER_DISCORD_ID nincs beállítva, tulajdonos-seed kihagyva.",
    );
    return;
  }

  const chiefRank = await prisma.rank.findUnique({
    where: { name: RANK_NAMES.CHIEF },
  });
  if (!chiefRank) {
    throw new Error(
      "A Chief Of CID rang nem található – futtasd a rang-seedet.",
    );
  }

  const icName = process.env.OWNER_IC_NAME?.trim() || "CID Owner";

  const owner = await prisma.user.upsert({
    where: { discordId },
    create: { discordId, name: icName },
    update: {},
  });

  const existingCharacter = await prisma.character.findFirst({
    where: { userId: owner.id },
  });

  if (existingCharacter) {
    console.log(
      `· A tulajdonos karakter már létezik: ${existingCharacter.icName}`,
    );
    return;
  }

  const character = await prisma.character.create({
    data: {
      userId: owner.id,
      icName,
      rankId: chiefRank.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorCharacterId: character.id,
      action: "OWNER_BOOTSTRAPPED",
      entityType: "Character",
      entityId: character.id,
      metadata: { discordId, icName },
    },
  });

  console.log(
    `✔ Tulajdonos létrehozva: ${icName} (${discordId}) – Chief Of CID.`,
  );
}

async function main() {
  await seedRanks();
  await seedOwner();
}

main()
  .catch((error) => {
    console.error("Seed hiba:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
