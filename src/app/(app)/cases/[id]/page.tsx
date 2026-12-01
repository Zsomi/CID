import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, StickyNote } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import {
  CaseStatusBadge,
  PriorityBadge,
  caseStatusLabel,
} from "@/components/case-badges";
import { formatDateTimeHu } from "@/lib/duty";
import {
  canCommentOnCase,
  canDeleteCase,
  canEditCase,
  canModerateNote,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

import { AddCaseNoteForm } from "./add-case-note-form";
import { CaseAssignees } from "./case-assignees";
import { DeleteCaseButton } from "./delete-case-button";
import { DeleteNoteButton } from "./delete-note-button";
import { EditCaseForm } from "./edit-case-form";

export const metadata = { title: "Akta részletei" };

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const context = await requireCharacterContext();
  const { id } = await params;

  const record = await prisma.case.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: {
          id: true,
          icName: true,
          rank: { select: { name: true } },
        },
      },
      assignees: {
        include: {
          character: {
            select: {
              id: true,
              icName: true,
              rank: { select: { name: true } },
            },
          },
        },
        orderBy: { assignedAt: "asc" },
      },
      notes: {
        include: {
          author: {
            select: {
              id: true,
              icName: true,
              rank: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!record) notFound();

  const actor = {
    characterId: context.character.id,
    rank: context.character.rank,
  };
  const assigneeIds = record.assignees.map((assignee) => assignee.characterId);
  const editable = canEditCase(actor, record.createdById);
  const canDelete = canDeleteCase(actor);
  const canComment = canCommentOnCase(actor, record.createdById, assigneeIds);

  const history = await prisma.auditLog.findMany({
    where: { entityType: "Case", entityId: record.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { actor: { select: { icName: true } } },
  });

  const statusChanges = history.filter(
    (log) => log.action === "CASE_STATUS_CHANGED",
  );

  const candidates = editable
    ? await prisma.character.findMany({
        where: {
          archivedAt: null,
          isActive: true,
          id: { notIn: assigneeIds },
        },
        select: { id: true, icName: true, rank: { select: { name: true } } },
        orderBy: [{ rank: { level: "desc" } }, { icName: "asc" }],
      })
    : [];

  return (
    <div className="space-y-6">
      <Link
        href="/cases"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-cyan"
      >
        <ArrowLeft className="size-3.5" />
        Vissza az aktákhoz
      </Link>

      <PageHeader
        title={`${record.caseNumber} · ${record.title}`}
        description={`Létrehozta: ${record.createdBy.icName} (${record.createdBy.rank.name}) · ${formatDateTimeHu(record.createdAt)} · Utoljára módosítva: ${formatDateTimeHu(record.updatedAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={record.priority} />
            <CaseStatusBadge status={record.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="panel p-5">
            <div className="panel-title">Akta adatai</div>

            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <Detail label="Ügyszám" value={record.caseNumber} mono />
              <Detail label="Státusz" value={caseStatusLabel(record.status)} />
              <Detail
                label="Prioritás"
                value={record.priority === "HIGH" ? "Kiemelt" : "Normál"}
              />
              <Detail
                label="Lezárva"
                value={
                  record.closedAt ? formatDateTimeHu(record.closedAt) : "–"
                }
              />
              <Detail
                label="Gyanúsított(ak)"
                value={record.suspects || "Nincs megadva"}
                className="sm:col-span-2"
              />
            </dl>

            <div className="mt-5 border-t border-border pt-4">
              <div className="field-label">Részletek / bizonyítékok</div>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-secondary-foreground/90">
                {record.details}
              </p>
            </div>
          </section>

          <section className="panel p-5">
            <div className="panel-title flex items-center gap-2">
              <StickyNote className="size-4 text-cyan" />
              Nyomozati megjegyzések
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {record.notes.length}
              </span>
            </div>

            {record.notes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Még nincs megjegyzés ehhez az aktához.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {record.notes.map((note) => (
                  <li key={note.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {note.author.icName}
                        </span>{" "}
                        · {note.author.rank.name} ·{" "}
                        {formatDateTimeHu(note.createdAt)}
                      </div>
                      {canModerateNote(actor, note.authorId) ? (
                        <DeleteNoteButton noteId={note.id} />
                      ) : null}
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-secondary-foreground/90">
                      {note.body}
                    </p>

                    {note.evidenceUrl ? (
                      <a
                        href={note.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan hover:underline"
                      >
                        <ExternalLink className="size-3" />
                        Bizonyíték megnyitása
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            {canComment ? (
              <div className="mt-4 border-t border-border pt-4">
                <AddCaseNoteForm caseId={record.id} />
              </div>
            ) : (
              <p className="mt-4 rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                Megjegyzést a létrehozó, a hozzárendelt nyomozók és a vezetők
                írhatnak.
              </p>
            )}
          </section>

          <section className="panel p-5">
            <div className="panel-title">Akta történet</div>

            {statusChanges.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nincs státusz-változás rögzítve ehhez az aktához.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {statusChanges.map((log) => {
                  const metadata = log.metadata as {
                    from?: string;
                    to?: string;
                  } | null;

                  return (
                    <li key={log.id} className="py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-foreground">
                          {metadata?.from && metadata?.to
                            ? `${metadata.from} → ${metadata.to}`
                            : "Státusz módosítva"}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {log.actor?.icName ?? "Rendszer"} ·{" "}
                          {formatDateTimeHu(log.createdAt)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="panel p-5">
            <div className="panel-title">Hozzárendelt nyomozók</div>
            <div className="mt-3">
              <CaseAssignees
                caseId={record.id}
                canEdit={editable}
                assignees={record.assignees.map((assignee) => ({
                  characterId: assignee.characterId,
                  icName: assignee.character.icName,
                  rankName: assignee.character.rank.name,
                }))}
                candidates={candidates.map((candidate) => ({
                  id: candidate.id,
                  label: `${candidate.icName} – ${candidate.rank.name}`,
                }))}
              />
            </div>
          </section>

          {editable ? (
            <section className="panel p-5">
              <div className="panel-title">Akta szerkesztése</div>
              <div className="mt-3">
                <EditCaseForm
                  caseId={record.id}
                  defaults={{
                    title: record.title,
                    suspects: record.suspects,
                    priority: record.priority,
                    status: record.status,
                    details: record.details,
                  }}
                />
              </div>
            </section>
          ) : (
            <section className="panel p-5">
              <div className="panel-title">Szerkesztés</div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Ezt az aktát csak a létrehozója vagy CASE_EDIT_ANY joggal
                rendelkező vezető szerkesztheti.
              </p>
            </section>
          )}

          {canDelete ? (
            <section className="panel border-destructive/30 p-5">
              <div className="panel-title text-red-300">Veszélyes művelet</div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                Az akta törlése végleges. A művelet bekerül az audit naplóba.
              </p>
              <div className="mt-3">
                <DeleteCaseButton
                  caseId={record.id}
                  caseNumber={record.caseNumber}
                />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  mono,
  className,
}: {
  label: string;
  value: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={
          mono
            ? "mt-0.5 font-mono text-sm font-semibold text-cyan"
            : "mt-0.5 text-sm font-semibold text-foreground"
        }
      >
        {value}
      </dd>
    </div>
  );
}
