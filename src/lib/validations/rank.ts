import { z } from "zod";

export const rankAssignSchema = z.object({
  targetCharacterId: z.string().min(1, "Válassz célkaraktert."),
  rankId: z.string().min(1, "Válassz rangot."),
});

export type RankAssignInput = z.infer<typeof rankAssignSchema>;
