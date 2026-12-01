import { cn } from "cn";

const sizes = {
  sm: "size-11 text-[11px]",
  md: "size-14 text-sm",
  lg: "size-20 text-lg",
} as const;

export function CidBadge({
  size = "md",
  className,
}: {
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col items-center justify-center rounded-full border-2 border-gold bg-[radial-gradient(circle_at_30%_25%,#233a54,#09131e_72%)] font-extrabold tracking-wider text-gold-soft shadow-[0_0_24px_rgba(212,168,79,0.15)]",
        sizes[size],
        className,
      )}
      aria-hidden
    >
      <span className="leading-none">CID</span>
      <span className="mt-0.5 text-[0.5em] font-semibold tracking-[0.18em] text-slate-300">
        BUREAU
      </span>
    </div>
  );
}
