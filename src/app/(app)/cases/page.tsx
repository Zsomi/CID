import Link from "next/link";
import { MessageSquare, Search } from "lucide-react";

import { toggleCaseStatusAction } from "@/app/_actions/cases";
import { CaseStatusBadge, PriorityBadge } from "@/components/case-badges";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Prisma } from "@/generated/prisma/client";
import { formatDateTimeHu } from "@/lib/duty";
import { canEditCase } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireCharacterContext } from "@/lib/session";

import { CreateCaseForm } from "./create-case-form";

export const metadata = { title: "Nyomozati akták" };

const PRIORITY_FILTERS = [
  { value: "", label: "Összes" },
  { value: "HIGH", label: "Kiemelt" },
  { value: "NORMAL", label: "Normál" },
] as const;

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; priority?: string }>;
}) {
  const context = await requireCharacterContext();
  const { q, priority } = await searchParams;
  const query = q?.trim() ?? "";
  const priorityFilter =
    priority === "HIGH" || priority === "NORMAL" ? priority : null;

  const where: Prisma.CaseWhereInput = {
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { suspects: { contains: query, mode: "insensitive" } },
            { caseNumber: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
  };

  const cases = await prisma.case.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      caseNumber: true,
      title: true,
      suspects: true,
      details: true,
      status: true,
      priority: true,
      createdById: true,
      createdAt: true,
      createdBy: { select: { icName: true } },
      _count: { select: { assignees: true, notes: true } },
    },
  });

  const canCreate = context.permissions.includes("CASE_CREATE");

  return (
    <div>
      <PageHeader
        title="Nyomozati akták"
        description="Az osztály közös ügynyilvántartása. Keresés ügyszám, cím vagy gyanúsított alapján."
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="panel h-fit p-5 lg:sticky lg:top-20">
          <div className="panel-title">Új nyomozati akta</div>
          {canCreate ? (
            <div className="mt-4">
              <CreateCaseForm />
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              A rangodhoz nem tartozik akta-létrehozási jog.
            </p>
          )}
        </section>

        <section className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="text-sm font-bold tracking-wide text-foreground uppercase">
              Nyilvántartott akták
              <span className="ml-2 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {cases.length}
              </span>
            </div>

            <form
              className="flex w-full flex-wrap gap-2 sm:w-auto"
              action="/cases"
            >
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  defaultValue={query}
                  placeholder="Keresés…"
                  className="h-8 pl-8"
                />
              </div>
              {priorityFilter ? (
                <input type="hidden" name="priority" value={priorityFilter} />
              ) : null}
              <Button type="submit" variant="secondary" size="sm">
                Keresés
              </Button>
            </form>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRIORITY_FILTERS.map((filter) => {
              const params = new URLSearchParams();
              if (query) params.set("q", query);
              if (filter.value) params.set("priority", filter.value);
              const href = params.size > 0 ? `/cases?${params}` : "/cases";

              return (
                <Link
                  key={filter.value || "all"}
                  href={href}
                  className={
                    priorityFilter === (filter.value || null)
                      ? "rounded-full border border-cyan/50 bg-cyan/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-soft"
                      : "rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:border-cyan/30 hover:text-cyan-soft"
                  }
                >
                  {filter.label}
                </Link>
              );
            })}
          </div>

          {cases.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {query
                ? `Nincs találat erre: „${query}”.`
                : priorityFilter
                  ? "Nincs ilyen prioritású akta."
                  : "Még nincs rögzített akta."}
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-border">
              {cases.map((record) => {
                const editable = canEditCase(
                  {
                    characterId: context.character.id,
                    rank: context.character.rank,
                  },
                  record.createdById,
                );

                return (
                  <li key={record.id} className="py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-cyan">
                        {record.caseNumber}
                      </span>
                      <PriorityBadge priority={record.priority} />
                      <CaseStatusBadge status={record.status} />
                      <span className="ml-auto text-[11px] text-muted-foreground">
                        {formatDateTimeHu(record.createdAt)}
                      </span>
                    </div>

                    <h2 className="mt-1.5 text-base font-bold text-foreground">
                      <Link
                        href={`/cases/${record.id}`}
                        className="hover:text-cyan"
                      >
                        {record.title}
                      </Link>
                    </h2>

                    {record.suspects ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        <span className="font-semibold text-secondary-foreground">
                          Gyanúsított:
                        </span>{" "}
                        {record.suspects}
                      </p>
                    ) : null}

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed whitespace-pre-line text-secondary-foreground/90">
                      {record.details}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span>Felvétel: {record.createdBy.icName}</span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="size-3" />
                          {record._count.notes} megjegyzés
                        </span>
                        <span>{record._count.assignees} nyomozó</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/cases/${record.id}`}
                          className="text-[11px] font-semibold text-cyan hover:underline"
                        >
                          Megnyitás
                        </Link>

                        {editable ? (
                          <form action={toggleCaseStatusAction}>
                            <input
                              type="hidden"
                              name="caseId"
                              value={record.id}
                            />
                            <Button
                              type="submit"
                              variant={
                                record.status === "CLOSED"
                                  ? "outline"
                                  : "secondary"
                              }
                              size="xs"
                            >
                              {record.status === "CLOSED"
                                ? "Újranyitás"
                                : "Lezárás"}
                            </Button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
