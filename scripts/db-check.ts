import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString } from "../src/lib/database-url";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Hiányzó DATABASE_URL.");
}

const connectionString = normalizePostgresConnectionString(databaseUrl);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

type IndexRow = { indexname: string };

async function main() {
  const ranks = await prisma.rank.findMany({ orderBy: { level: "desc" } });
  console.log(`Rangok (${ranks.length}):`);
  for (const rank of ranks) {
    console.log(
      `  ${String(rank.level).padStart(3)}  ${rank.name.padEnd(24)} ${rank.permissions.join(", ")}`,
    );
  }

  const indexes = await prisma.$queryRaw<IndexRow[]>`
    SELECT indexname
    FROM pg_indexes
    WHERE tablename = 'DutySession'
      AND indexname = 'DutySession_one_open_per_character'
  `;

  if (indexes.length === 0) {
    throw new Error(
      "Hiányzik a DutySession_one_open_per_character részleges egyedi index.",
    );
  }

  console.log(
    "✔ Egy nyitott duty session / karakter DB-szintű szabály megvan.",
  );
}

main()
  .catch((error) => {
    console.error("DB ellenőrzés hiba:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
