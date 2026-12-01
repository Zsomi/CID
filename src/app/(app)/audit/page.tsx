import { AccessDenied } from "@/components/access-denied";
import { PageHeader } from "@/components/page-header";
import { formatDateTimeHu } from "@/lib/duty";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

export const metadata = { title: "Audit napló" };

const ACTION_LABELS: Record<string, string> = {
  RANK_ASSIGNED: "Rang kiosztva",
  CASE_CREATED: "Akta létrehozva",
  CASE_UPDATED: "Akta módosítva",
  CASE_STATUS_CHANGED: "Akta státusz változott",
  CASE_DELETED: "Akta törölve",
  CASE_NOTE_ADDED: "Megjegyzés hozzáadva",
  CASE_NOTE_DELETED: "Megjegyzés törölve",
  CASE_ASSIGNEE_ADDED: "Nyomozó hozzárendelve",
  CASE_ASSIGNEE_REMOVED: "Nyomozó eltávolítva",
  DUTY_STARTED: "Duty indítva",
  DUTY_CLOSED: "Duty lezárva",
  CHARACTER_CREATED: "Karakter létrehozva",
  CHARACTER_ARCHIVED: "Karakter archiválva",
  CHARACTER_DELETED: "Karakter törölve",
  ACCOUNT_DELETED: "Fiók törölve",
  OWNER_BOOTSTRAPPED: "Tulajdonos létrehozva",
};

const ACTION_TONES: Record<string, string> = {
  RANK_ASSIGNED: "border-gold/40 text-gold",
  CASE_CREATED: "border-cyan/40 text-cyan-soft",
  CASE_UPDATED: "border-cyan/40 text-cyan-soft",
  CASE_STATUS_CHANGED: "border-cyan/40 text-cyan-soft",
  CASE_NOTE_ADDED: "border-cyan/40 text-cyan-soft",
  CASE_NOTE_DELETED: "border-destructive/40 text-red-300",
  CASE_ASSIGNEE_ADDED: "border-cyan/40 text-cyan-soft",
  CASE_ASSIGNEE_REMOVED: "border-destructive/40 text-red-300",
  DUTY_STARTED: "border-success/40 text-success",
  DUTY_CLOSED: "border-success/40 text-success",
  CASE_DELETED: "border-destructive/40 text-red-300",
  CHARACTER_CREATED: "border-gold/40 text-gold",
  CHARACTER_DELETED: "border-destructive/40 text-red-300",
  ACCOUNT_DELETED: "border-destructive/40 text-red-300",
  OWNER_BOOTSTRAPPED: "border-gold/40 text-gold",
};

export default async function AuditPage() {
  const context = await requireCharacterContext();

  if (!context.permissions.includes("AUDIT_VIEW")) {
    return (
      <div>
        <PageHeader title="Audit napló" />
        <AccessDenied description="Az audit naplót csak Chief Of CID és Detective Captain tekintheti meg." />
      </div>
    );
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { icName: true } } },
  });

  return (
    <div>
      <PageHeader
        title="Audit napló"
        description="A rendszer legutóbbi 100 naplózott művelete. A bejegyzések nem módosíthatók."
      />

      <section className="panel p-5">
        {logs.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Még nincs audit bejegyzés.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border bg-secondary/40 px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                        ACTION_TONES[log.action] ??
                        "border-border text-muted-foreground"
                      }`}
                    >
                      {ACTION_LABELS[log.action] ?? log.action}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {log.entityType} · {log.entityId.slice(0, 12)}…
                    </span>
                  </div>

                  <div className="mt-1 text-sm text-foreground">
                    {log.actor?.icName ?? "Rendszer"}
                  </div>

                  {log.metadata ? (
                    <pre className="mt-1 max-w-2xl overflow-x-auto rounded bg-muted/40 px-2 py-1 font-mono text-[10px] text-muted-foreground">
                      {JSON.stringify(log.metadata, null, 0)}
                    </pre>
                  ) : null}
                </div>

                <span className="text-[11px] text-muted-foreground">
                  {formatDateTimeHu(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
