import "dotenv/config";

import { randomBytes } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString } from "../src/lib/database-url";
import { RANK_NAMES } from "../src/lib/ranks";

/**
 * Helyi fejlesztői segédeszköz: Discord OAuth nélkül hoz létre egy belépett
 * munkamenetet, hogy a bejelentkezés mögötti oldalak böngészőből is
 * kipróbálhatók legyenek.
 *
 * Használat: npm run db:dev-session
 * A kiírt cookie-t sard be a böngészőbe `authjs.session-token` néven
 * (localhost). Éles környezetben nem fut le.
 */

if (process.env.NODE_ENV === "production") {
  throw new Error("A dev-session script éles környezetben nem használható.");
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Hiányzó DATABASE_URL.");
}
const connectionString = normalizePostgresConnectionString(databaseUrl);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const DEV_DISCORD_ID = "dev-local-discord-id";
const DEV_IC_NAME = "Dev Nyomozó";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function main() {
  const rank = await prisma.rank.findUnique({
    where: { name: RANK_NAMES.SERGEANT },
  });
  if (!rank) {
    throw new Error("Futtasd előbb: npm run db:seed");
  }

  const user = await prisma.user.upsert({
    where: { discordId: DEV_DISCORD_ID },
    create: { discordId: DEV_DISCORD_ID, name: DEV_IC_NAME },
    update: {},
  });

  let character = await prisma.character.findFirst({
    where: { userId: user.id },
  });

  if (!character) {
    character = await prisma.character.create({
      data: { userId: user.id, icName: DEV_IC_NAME, rankId: rank.id },
    });
  }

  const sessionToken = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.deleteMany({ where: { userId: user.id } });
  await prisma.session.create({
    data: { sessionToken, userId: user.id, expires },
  });

  console.log("✔ Helyi dev munkamenet létrehozva.");
  console.log(`  Felhasználó: ${user.name} (${user.discordId})`);
  console.log(`  Karakter:   ${character.icName} – ${rank.name}`);
  console.log(`  Lejárat:    ${expires.toISOString()}`);
  console.log("");
  console.log(`  authjs.session-token=${sessionToken}`);
  console.log("");
  console.log(
    "  Böngészőben: DevTools → Application → Cookies → http://localhost:3000",
  );
  console.log(
    "  Ott vedd fel a fenti nevet és értéket, majd nyisd meg a /dashboard oldalt.",
  );
}

main()
  .catch((error) => {
    console.error("Dev-session hiba:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
