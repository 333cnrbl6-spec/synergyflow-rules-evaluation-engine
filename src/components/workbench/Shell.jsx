import { Link, useRouterState } from "@tanstack/react-router";
import { EXPERIMENT, ROLES } from "@/lib/workbench";
import { useRole } from "@/components/workbench/RoleContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Overview" },
  { to: "/rules", label: "Rule Library" },
  { to: "/evaluations", label: "Evaluation Queue" },
  { to: "/exceptions", label: "Exceptions & Overrides" },
  { to: "/audit", label: "Rule & Evaluation Audit" },
];

export default function Shell({ children }) {
  const { role, setRole } = useRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-2.5 gap-y-1 px-5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em]">
          {EXPERIMENT.banners.map((banner, i) => (
            <span key={banner} className="flex items-center gap-2.5">
              {i > 0 ? <span className="text-primary-foreground/35">/</span> : null}
              <span className={i === 0 ? "font-semibold" : "text-primary-foreground/60"}>
                {banner}
              </span>
            </span>
          ))}
        </div>
      </div>

      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pb-0 pt-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Link
              to="/"
              className="font-heading text-[15px] font-semibold tracking-tight text-foreground"
            >
              SynergyFlow · Rules &amp; Evaluation Workbench
            </Link>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {EXPERIMENT.code}
            </span>
            <span className="hidden rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.16em] text-foreground lg:inline">
              RULE ≠ EVALUATION ≠ DECISION
            </span>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <label
              htmlFor="demo-role"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
            >
              Acting as
            </label>
            <select
              id="demo-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 text-[12.5px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {Object.values(ROLES).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mx-auto max-w-[1440px] px-5">
          <nav className="flex gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "-mb-px whitespace-nowrap border-b-2 px-2.5 py-2 text-[12.5px] transition-colors",
                  isActive(item.to)
                    ? "border-foreground font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-7">{children}</main>

      <footer className="mt-8 border-t border-border bg-card">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          <span>{EXPERIMENT.experiment}</span>
          <span>Synthetic demonstration data only · not production ready</span>
        </div>
      </footer>
    </div>
  );
}