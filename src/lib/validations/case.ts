import { z } from "zod";

export const casePrioritySchema = z.enum(["NORMAL", "HIGH"]);

export const caseStatusSchema = z.enum(["OPEN", "IN_PROGRESS", "CLOSED"]);

const titleSchema = z
  .string()
  .trim()
  .min(3, "Az ügy megnevezése legalább 3 karakter legyen.")
  .max(120, "Az ügy megnevezése legfeljebb 120 karakter lehet.");

const suspectsSchema = z
  .string()
  .trim()
  .max(300, "A gyanúsítottak felsorolása legfeljebb 300 karakter lehet.")
  .default("");

const detailsSchema = z
  .string()
  .trim()
  .min(10, "A részletek legalább 10 karakter legyenek.")
  .max(5000, "A részletek legfeljebb 5000 karakter lehetnek.");

export const caseCreateSchema = z.object({
  title: titleSchema,
  suspects: suspectsSchema,
  priority: casePrioritySchema.default("NORMAL"),
  details: detailsSchema,
});

export const caseUpdateSchema = z.object({
  caseId: z.string().min(1, "Hiányzó aktaazonosító."),
  title: titleSchema,
  suspects: suspectsSchema,
  priority: casePrioritySchema.default("NORMAL"),
  status: caseStatusSchema.default("OPEN"),
  details: detailsSchema,
});

export const caseNoteSchema = z.object({
  caseId: z.string().min(1, "Hiányzó aktaazonosító."),
  body: z
    .string()
    .trim()
    .min(3, "A megjegyzés legalább 3 karakter legyen.")
    .max(5000, "A megjegyzés legfeljebb 5000 karakter lehet."),
  evidenceUrl: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(500, "A bizonyíték-link legfeljebb 500 karakter lehet.")
        .url("A bizonyíték-linknek érvényes URL-nek kell lennie."),
    ])
    .default(""),
});

export const caseAssigneeSchema = z.object({
  caseId: z.string().min(1, "Hiányzó aktaazonosító."),
  characterId: z.string().min(1, "Válassz nyomozót."),
});

export type CaseCreateInput = z.infer<typeof caseCreateSchema>;
export type CaseUpdateInput = z.infer<typeof caseUpdateSchema>;
export type CaseNoteInput = z.infer<typeof caseNoteSchema>;

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" ");
}
