import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Mono,
  Notice,
  PageHeader,
  Panel,
  SimulatedLabel,
  StatCard,
  Table,
  Td,
  Th,
} from "@/components/workbench/parts";
import LifecycleStrip from "@/components/workbench/LifecycleStrip";
import SeparationPanel from "@/components/workbench/SeparationPanel";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { isAwaitingReview } from "@/lib/workbenchSelectors";
import { EXPERIMENT, OUTCOME_META, metaFor } from "@/lib/workbench";

export const Route = createFileRoute("/")({
  component: OverviewPage,
  head: () => ({
    meta: [
      { title: "Overview · SynergyFlow Rules & Evaluation Workbench" },
      {
        name: "description",
        content:
          "Disposable reference prototype for a candidate vertical-agnostic Rules & Evaluation capability. Synthetic data only.",
      },
    ],
  }),
});

function OverviewPage() {
  const { data, loading, error } = useWorkbenchData();

  if (loading) {
    return (
      <div className="py-20 text-center text-[13px] text-muted-foreground">
        Loading synthetic demonstration records…
      </div>
    );
  }

  if (error || !data) {
    return (
      <Notice tone="rose">
        The demonstration records could not be loaded. This prototype stores its synthetic corpus in
        the app database; reload the page to try again.
      </Notice>
    );
  }

  const evaluations = data.RuleEvaluation;
  const contextsWithApplicability = new Set(data.RuleApplicability.map((a) => a.context_id));

  const stats = [
    {
      label: "Active rules",
      value: data.RuleDefinition.filter((r) => r.status === "active").length,
      hint: "Rule definitions with an active version",
    },
    {
      label: "Draft rule versions",
      value: data.RuleVersion.filter((v) => v.status === "draft").length,
      hint: "Creation never activates a version",
    },
    {
      label: "Contexts awaiting applicability",
      value: data.RuleContext.filter((c) => !contextsWithApplicability.has(c.context_id)).length,
      hint: "No applicability established",
    },
    {
      label: "Evaluations awaiting review",
      value: evaluations.filter((e) => isAwaitingReview(data, e)).length,
      hint: "Completed with no authorised decision",
    },
    {
      label: "Indeterminate",
      value: evaluations.filter((e) => e.outcome === "indeterminate").length,
      hint: "A legitimate outcome, not an error",
    },
    {
      label: "Conflicting evidence",
      value: evaluations.filter((e) => e.outcome === "conflicting_evidence").length,
      hint: "A legitimate outcome, not an error",
    },
    {
      label: "Open exceptions",
      value: data.EvaluationException.filter((x) =>
        ["open", "under_review"].includes(x.status),
      ).length,
      hint: "Scoped to one evaluation and context",
    },
    {
      label: "Authorised downstream decisions",
      value: data.EvaluationDecision.filter((d) => d.decision === "authorise_downstream_state")
        .length,
      hint: "Traceable to rule version and input set",
    },
    {
      label: "Failed evaluations",
      value: evaluations.filter((e) => e.processing_status === "failed").length,
      hint: "Remain visible after recovery",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        reference={`${EXPERIMENT.code} · ${EXPERIMENT.experiment}`}
        title="Rules & Evaluation Workbench"
        description="A candidate shared spine vertebra: versioned rules, separately evaluated applicability, frozen input sets, simulated evaluations, exceptions and explicitly authorised downstream state — exercised by four deliberately different synthetic contexts on one shared core."
        actions={
          <Link
            to="/evaluations"
            className="rounded bg-primary px-2.5 py-1.5 text-[12.5px] font-medium text-primary-foreground"
          >
            Open evaluation queue
          </Link>
        }
      />

      <Panel
        title="Candidate lifecycle"
        subtitle="Versioned Rule → Applicability → Required Inputs / Evidence / State → Evaluation → Finding → Exception / Uncertainty → Human or Explicitly Delegated Authority → Governed Downstream State"
      >
        <LifecycleStrip />
      </Panel>

      <SeparationPanel />

      <div>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-[12px] font-semibold uppercase tracking-[0.12em]">
            Demonstration state
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            derived from the synthetic records
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
          {stats.map((stat) => (
            <StatCard key={stat.label} label={stat.label} value={stat.value} hint={stat.hint} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Panel
          title="Synthetic contexts on one shared core"
          subtitle="No vertical-specific field exists on any rule or evaluation record. Verticals supply rule packs; the engine supplies mechanics."
          dense
        >
          <Table>
            <thead>
              <tr>
                <Th>Context</Th>
                <Th>Type</Th>
                <Th>Applicability</Th>
                <Th>Demonstrated outcomes</Th>
              </tr>
            </thead>
            <tbody>
              {data.RuleContext.map((context) => {
                const mine = evaluations.filter((e) => e.context_id === context.context_id);
                const outcomes = [...new Set(mine.map((e) => e.outcome).filter(Boolean))];
                const applicability = data.RuleApplicability.filter(
                  (a) => a.context_id === context.context_id,
                );
                return (
                  <tr key={context.id}>
                    <Td>
                      <Link
                        to="/evaluations"
                        className="font-mono text-[12px] font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
                      >
                        {context.external_reference}
                      </Link>
                      <div className="mt-0.5 max-w-[22rem] text-[11.5px] leading-snug text-muted-foreground">
                        {context.context_summary}
                      </div>
                    </Td>
                    <Td>
                      <Mono className="text-[11px] text-muted-foreground">
                        {context.context_type}
                      </Mono>
                    </Td>
                    <Td>
                      {applicability.length ? (
                        <Mono className="text-[11px]">
                          {[...new Set(applicability.map((a) => a.applicability_outcome))].join(", ")}
                        </Mono>
                      ) : (
                        <span className="font-mono text-[11px] text-amber-900">awaiting</span>
                      )}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {outcomes.length ? (
                          outcomes.map((outcome) => (
                            <span
                              key={outcome}
                              className="font-mono text-[10.5px] text-muted-foreground"
                            >
                              {metaFor(OUTCOME_META, outcome).label}
                            </span>
                          ))
                        ) : (
                          <span className="font-mono text-[10.5px] text-muted-foreground">
                            no evaluation yet
                          </span>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Panel>

        <div className="space-y-4">
          <Panel title="Experimental status">
            <ul className="space-y-2">
              {EXPERIMENT.banners.map((banner) => (
                <li key={banner} className="flex items-start gap-2">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-foreground" />
                  <span className="font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-foreground">
                    {banner}
                  </span>
                </li>
              ))}
            </ul>
            <Notice className="mt-3" tone="stone">
              This prototype is not proof that SF-SPINE-002 has been found. It is evidence to be
              compared later against the archaeological corpus.
            </Notice>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              Assessment of whether this candidate is worth taking further rests with a
              cross-disciplinary review group, not with this prototype.
            </p>
          </Panel>

          <Panel title="Simulated outputs">
            <SimulatedLabel />
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
              Evaluation execution is simulated by a deterministic shared processor interpreting each
              rule version&rsquo;s structured evaluation definition. It is not an external rule engine
              and not an AI determination. Machine confidence is not authority.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}