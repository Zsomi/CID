import { z } from "zod";

export const characterCreateSchema = z.object({
  icName: z
    .string()
    .trim()
    .min(3, "Az IC név legalább 3 karakter legyen.")
    .max(60, "Az IC név legfeljebb 60 karakter lehet.")
    .regex(
      /^[\p{L}\p{N} .'-]+$/u,
      "Az IC név csak betűt, számot, szóközt, pontot, aposztrófot és kötőjelet tartalmazhat.",
    ),
});

export type CharacterCreateInput = z.infer<typeof characterCreateSchema>;
