import type { CaseStatus } from "@/generated/prisma/client";

import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

export function PriorityBadge({ priority }: { priority: "NORMAL" | "HIGH" }) {
  if (priority === "NORMAL") {
    return (
      <Badge
        variant="outline"
        className="border-border bg-muted/50 text-[10px] font-semibold text-muted-foreground"
      >
        NORMÁL
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-destructive/50 bg-destructive/10 text-[10px] font-bold text-red-300"
    >
      KIEMELT
    </Badge>
  );
}

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const map = {
    OPEN: { label: "NYITOTT", cls: "border-cyan/40 text-cyan-soft" },
    IN_PROGRESS: {
      label: "FOLYAMATBAN",
      cls: "border-warning/50 text-amber-300",
    },
    CLOSED: { label: "LEZÁRT", cls: "border-success/40 text-success" },
  } as const;

  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide",
        map[status].cls,
      )}
    >
      {map[status].label}
    </span>
  );
}

export function caseStatusLabel(status: CaseStatus): string {
  return status === "OPEN"
    ? "Nyitott"
    : status === "IN_PROGRESS"
      ? "Folyamatban"
      : "Lezárt";
}
