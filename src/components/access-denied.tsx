import { ShieldAlert } from "lucide-react";

export function AccessDenied({
  title = "Nincs jogosultságod",
  description = "Ez a felület csak a megfelelő ranggal rendelkező tagok számára érhető el.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="panel flex flex-col items-center gap-2 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10 text-red-300">
        <ShieldAlert className="size-6" />
      </span>
      <h2 className="mt-2 text-lg font-bold text-foreground">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
