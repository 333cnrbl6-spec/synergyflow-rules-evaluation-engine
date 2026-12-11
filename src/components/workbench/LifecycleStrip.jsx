import { cn } from "@/lib/utils";
import { LIFECYCLE } from "@/lib/workbench";

export default function LifecycleStrip({ activeIndex }) {
  return (
    <div className="flex flex-wrap items-stretch gap-1.5">
      {LIFECYCLE.map((step, i) => (
        <div key={step} className="flex items-center gap-1.5">
          <div
            className={cn(
              "rounded border px-2.5 py-1.5",
              activeIndex === i
                ? "border-foreground/30 bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground",
            )}
          >
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] opacity-60">
              step {i + 1}
            </div>
            <div className="mt-0.5 text-[12px] font-medium leading-tight">{step}</div>
          </div>
          {i < LIFECYCLE.length - 1 ? (
            <span className="select-none text-[12px] text-muted-foreground">→</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}