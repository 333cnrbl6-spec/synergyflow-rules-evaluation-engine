import { cn } from "@/lib/utils";
import { SIMULATED_LABEL, TONES } from "@/lib/workbench";

export function PageHeader({ title, reference, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
      <div className="min-w-0">
        {reference ? (
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {reference}
          </div>
        ) : null}
        <h1 className="font-heading text-[22px] font-semibold leading-tight tracking-tight text-foreground">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, dense }) {
  return (
    <section className={cn("rounded-md border border-border bg-card", className)}>
      {title || actions ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.12em] text-foreground">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={dense ? "" : "p-4"}>{children}</div>
    </section>
  );
}

export function Field({ label, children, className, mono }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 text-[13px] leading-relaxed text-foreground",
          mono && "font-mono text-[12px]",
        )}
      >
        {children === null || children === undefined || children === "" ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

export function Mono({ children, className }) {
  return <span className={cn("font-mono text-[12px]", className)}>{children}</span>;
}

export function Table({ children, className }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-[13px]", className)}>{children}</table>
    </div>
  );
}

export function Th({ children, className }) {
  return (
    <th
      className={cn(
        "border-b border-border bg-muted/50 px-3 py-2 text-left align-bottom font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }) {
  return (
    <td className={cn("border-b border-border/60 px-3 py-2.5 align-top text-foreground", className)}>
      {children}
    </td>
  );
}

export function Notice({ children, tone = "slate", className }) {
  return (
    <div className={cn("rounded border px-3 py-2 text-[12.5px] leading-relaxed", TONES[tone], className)}>
      {children}
    </div>
  );
}

export function SimulatedLabel({ className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-[9.5px] uppercase leading-[1.5] tracking-[0.1em] text-amber-900",
        className,
      )}
    >
      {SIMULATED_LABEL}
    </span>
  );
}

export function StatCard({ label, value, hint, emphasis }) {
  return (
    <div
      className={cn(
        "rounded-md border bg-card px-3.5 py-3",
        emphasis ? "border-foreground/25" : "border-border",
      )}
    >
      <div className="font-mono text-[10px] uppercase leading-tight tracking-[0.1em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-1.5 font-heading text-[26px] font-semibold leading-none tracking-tight text-foreground">
        {value}
      </div>
      {hint ? (
        <div className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

export function EmptyState({ children }) {
  return (
    <div className="px-4 py-10 text-center text-[13px] text-muted-foreground">{children}</div>
  );
}

export function JsonBlock({ value, className }) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return (
    <pre
      className={cn(
        "overflow-x-auto rounded border border-border bg-muted/40 p-3 font-mono text-[11.5px] leading-relaxed text-foreground",
        className,
      )}
    >
      {text}
    </pre>
  );
}