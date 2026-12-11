import { SEPARATION } from "@/lib/workbench";

export default function SeparationPanel() {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.12em]">
          Central separation
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          These three concepts are never silently collapsed.
        </p>
      </div>
      <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
        {SEPARATION.map((s, i) => (
          <div key={s.term} className="p-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] text-muted-foreground">0{i + 1}</span>
              <span className="font-heading text-[15px] font-semibold tracking-tight">{s.term}</span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-border bg-muted/50 px-4 py-2 font-mono text-[11px] tracking-[0.2em] text-foreground">
        RULE ≠ EVALUATION ≠ DECISION
      </div>
    </div>
  );
}