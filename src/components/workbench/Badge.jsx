import { cn } from "@/lib/utils";
import { TONES } from "@/lib/workbench";

export default function Badge({ tone = "slate", children, className, mono = true }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium leading-[1.35]",
        mono && "font-mono",
        TONES[tone] || TONES.slate,
        className,
      )}
    >
      {children}
    </span>
  );
}