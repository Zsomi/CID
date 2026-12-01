"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { authorizeAction } from "@/lib/authorization";
import {
  canCommentOnCase,
  canEditCase,
  canModerateNote,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  caseAssigneeSchema,
  caseCreateSchema,
  caseNoteSchema,
  caseUpdateSchema,
  formatZodError,
} from "@/lib/validations/case";

export type CaseFormState = {
  ok?: boolean;
  error?: string;
  message?: string;
} | null;

function revalidateCase(caseId: string) {
  revalidatePath("/cases");
  revalidatePath(`/cases/${caseId}`);
  revalidatePath("/dashboard");
}

export async function createCaseAction(
  _previousState: CaseFormState,
  formData: FormData,
): Promise<CaseFormState> {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return { error: authorization.error };

  const parsed = caseCreateSchema.safeParse({
    title: formData.get("title"),
    suspects: formData.get("suspects") ?? "",
    priority: formData.get("priority") ?? "NORMAL",
    details: formData.get("details"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { character } = authorization.context;
  const { title, suspects, priority, details } = parsed.data;

  try {
    await prisma.$transaction(async (transaction) => {
      const year = new Date().getFullYear();

      // Atomic counter: párhuzamos mentésnél sem kap két akta azonos számot.
      const counter = await transaction.caseCounter.upsert({
        where: { year },
        create: { year, value: 1 },
        update: { value: { increment: 1 } },
      });

      const caseNumber = `CID-${year}-${String(counter.value).padStart(4, "0")}`;

      const record = await transaction.case.create({
        data: {
          caseNumber,
          title,
          suspects,
          priority,
          details,
          createdById: character.id,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "CASE_CREATED",
          entityType: "Case",
          entityId: record.id,
          metadata: { caseNumber, title, priority },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error: "Az ügyszám ütközött egy párhuzamos mentéssel. Próbáld újra.",
      };
    }
    console.error("[cases] Akta mentése sikertelen:", error);
    return { error: "Az akta mentése nem sikerült." };
  }

  revalidatePath("/cases");
  revalidatePath("/dashboard");

  return { ok: true };
}

export async function updateCaseAction(
  _previousState: CaseFormState,
  formData: FormData,
): Promise<CaseFormState> {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return { error: authorization.error };

  const parsed = caseUpdateSchema.safeParse({
    caseId: formData.get("caseId"),
    title: formData.get("title"),
    suspects: formData.get("suspects") ?? "",
    priority: formData.get("priority") ?? "NORMAL",
    status: formData.get("status") ?? "OPEN",
    details: formData.get("details"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { character } = authorization.context;
  const { caseId, title, suspects, priority, status, details } = parsed.data;

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: {
      id: true,
      caseNumber: true,
      status: true,
      createdById: true,
    },
  });

  if (!record) return { error: "Az akta nem található." };

  if (
    !canEditCase(
      { characterId: character.id, rank: character.rank },
      record.createdById,
    )
  ) {
    return { error: "Nincs jogosultságod módosítani ezt az aktát." };
  }

  const statusChanged = record.status !== status;
  const closedAt =
    status === "CLOSED"
      ? record.status === "CLOSED"
        ? undefined
        : new Date()
      : null;

  await prisma.$transaction(async (transaction) => {
    await transaction.case.update({
      where: { id: record.id },
      data: {
        title,
        suspects,
        priority,
        status,
        details,
        ...(closedAt !== undefined ? { closedAt } : {}),
      },
    });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_UPDATED",
        entityType: "Case",
        entityId: record.id,
        metadata: { caseNumber: record.caseNumber, title },
      },
    });

    if (statusChanged) {
      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "CASE_STATUS_CHANGED",
          entityType: "Case",
          entityId: record.id,
          metadata: { from: record.status, to: status },
        },
      });
    }
  });

  revalidateCase(record.id);

  return { ok: true, message: "Az akta módosításai mentve." };
}

export async function toggleCaseStatusAction(formData: FormData) {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return;

  const caseId = String(formData.get("caseId") ?? "");
  if (!caseId) return;

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, status: true, createdById: true },
  });

  if (!record) return;

  const { character } = authorization.context;
  const canEdit = canEditCase(
    { characterId: character.id, rank: character.rank },
    record.createdById,
  );

  if (!canEdit) return;

  const nextStatus = record.status === "CLOSED" ? "OPEN" : "CLOSED";

  await prisma.$transaction(async (transaction) => {
    await transaction.case.update({
      where: { id: record.id },
      data: {
        status: nextStatus,
        closedAt: nextStatus === "CLOSED" ? new Date() : null,
      },
    });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_STATUS_CHANGED",
        entityType: "Case",
        entityId: record.id,
        metadata: { from: record.status, to: nextStatus },
      },
    });
  });

  revalidateCase(record.id);
}

export async function deleteCaseAction(
  _previousState: CaseFormState,
  formData: FormData,
): Promise<CaseFormState> {
  const authorization = await authorizeAction("CASE_DELETE");
  if (!authorization.ok) return { error: authorization.error };

  const caseId = String(formData.get("caseId") ?? "");
  if (!caseId) return { error: "Hiányzó aktaazonosító." };

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, caseNumber: true, title: true },
  });

  if (!record) return { error: "Az akta nem található." };

  const { character } = authorization.context;

  await prisma.$transaction(async (transaction) => {
    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_DELETED",
        entityType: "Case",
        entityId: record.id,
        metadata: { caseNumber: record.caseNumber, title: record.title },
      },
    });

    await transaction.case.delete({ where: { id: record.id } });
  });

  revalidatePath("/cases");
  revalidatePath("/dashboard");
  redirect("/cases");
}

export async function addCaseNoteAction(
  _previousState: CaseFormState,
  formData: FormData,
): Promise<CaseFormState> {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return { error: authorization.error };

  const parsed = caseNoteSchema.safeParse({
    caseId: formData.get("caseId"),
    body: formData.get("body"),
    evidenceUrl: formData.get("evidenceUrl") ?? "",
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { character } = authorization.context;
  const { caseId, body, evidenceUrl } = parsed.data;

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: {
      id: true,
      createdById: true,
      assignees: { select: { characterId: true } },
    },
  });

  if (!record) return { error: "Az akta nem található." };

  if (
    !canCommentOnCase(
      { characterId: character.id, rank: character.rank },
      record.createdById,
      record.assignees.map((assignee) => assignee.characterId),
    )
  ) {
    return {
      error:
        "Ehhez az aktához csak a létrehozó, a hozzárendelt nyomozók és a vezetők írhatnak megjegyzést.",
    };
  }

  await prisma.$transaction(async (transaction) => {
    const note = await transaction.caseNote.create({
      data: {
        caseId: record.id,
        authorId: character.id,
        body,
        evidenceUrl: evidenceUrl || null,
      },
    });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_NOTE_ADDED",
        entityType: "Case",
        entityId: record.id,
        metadata: { noteId: note.id },
      },
    });
  });

  revalidateCase(record.id);

  return { ok: true, message: "Megjegyzés hozzáadva." };
}

export async function deleteCaseNoteAction(formData: FormData) {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return;

  const noteId = String(formData.get("noteId") ?? "");
  if (!noteId) return;

  const note = await prisma.caseNote.findUnique({
    where: { id: noteId },
    select: { id: true, caseId: true, authorId: true },
  });

  if (!note) return;

  const { character } = authorization.context;

  if (
    !canModerateNote(
      { characterId: character.id, rank: character.rank },
      note.authorId,
    )
  ) {
    return;
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.caseNote.delete({ where: { id: note.id } });

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_NOTE_DELETED",
        entityType: "Case",
        entityId: note.caseId,
        metadata: { noteId: note.id },
      },
    });
  });

  revalidateCase(note.caseId);
}

export async function assignCaseAction(
  _previousState: CaseFormState,
  formData: FormData,
): Promise<CaseFormState> {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return { error: authorization.error };

  const parsed = caseAssigneeSchema.safeParse({
    caseId: formData.get("caseId"),
    characterId: formData.get("characterId"),
  });

  if (!parsed.success) {
    return { error: formatZodError(parsed.error) };
  }

  const { character } = authorization.context;
  const { caseId, characterId } = parsed.data;

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, createdById: true },
  });

  if (!record) return { error: "Az akta nem található." };

  if (
    !canEditCase(
      { characterId: character.id, rank: character.rank },
      record.createdById,
    )
  ) {
    return {
      error: "Nincs jogosultságod nyomozót hozzárendelni ehhez az aktához.",
    };
  }

  const target = await prisma.character.findUnique({
    where: { id: characterId },
    select: { id: true, icName: true, archivedAt: true },
  });

  if (!target || target.archivedAt) {
    return { error: "A kiválasztott karakter nem található." };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.caseAssignee.create({
        data: { caseId: record.id, characterId: target.id },
      });

      await transaction.auditLog.create({
        data: {
          actorCharacterId: character.id,
          action: "CASE_ASSIGNEE_ADDED",
          entityType: "Case",
          entityId: record.id,
          metadata: { characterId: target.id, icName: target.icName },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: `${target.icName} már hozzá van rendelve az aktához.` };
    }
    console.error("[cases] Hozzárendelés sikertelen:", error);
    return { error: "A nyomozó hozzárendelése nem sikerült." };
  }

  revalidateCase(record.id);

  return { ok: true, message: `${target.icName} hozzárendelve az aktához.` };
}

export async function unassignCaseAction(formData: FormData) {
  const authorization = await authorizeAction("CASE_CREATE");
  if (!authorization.ok) return;

  const parsed = caseAssigneeSchema.safeParse({
    caseId: formData.get("caseId"),
    characterId: formData.get("characterId"),
  });

  if (!parsed.success) return;

  const { character } = authorization.context;
  const { caseId, characterId } = parsed.data;

  const record = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, createdById: true },
  });

  if (!record) return;

  if (
    !canEditCase(
      { characterId: character.id, rank: character.rank },
      record.createdById,
    )
  ) {
    return;
  }

  const target = await prisma.character.findUnique({
    where: { id: characterId },
    select: { icName: true },
  });

  await prisma.$transaction(async (transaction) => {
    const deleted = await transaction.caseAssignee.deleteMany({
      where: { caseId: record.id, characterId },
    });

    if (deleted.count === 0) return;

    await transaction.auditLog.create({
      data: {
        actorCharacterId: character.id,
        action: "CASE_ASSIGNEE_REMOVED",
        entityType: "Case",
        entityId: record.id,
        metadata: { characterId, icName: target?.icName ?? null },
      },
    });
  });

  revalidateCase(record.id);
}
