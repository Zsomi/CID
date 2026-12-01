import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const context = await requireCharacterContext();

  const activeDuty = await prisma.dutySession.findFirst({
    where: { characterId: context.character.id, endedAt: null },
    select: { id: true },
  });

  return (
    <AppShell
      icName={context.character.icName}
      rankName={context.character.rank.name}
      discordName={context.user.name}
      permissions={context.permissions}
      dutyActive={Boolean(activeDuty)}
    >
      {children}
    </AppShell>
  );
}
