import { createFileRoute, Link } from "@tanstack/react-router";
import Badge from "@/components/workbench/Badge";
import AuditTrail from "@/components/workbench/AuditTrail";
import DecisionPanel from "@/components/workbench/DecisionPanel";
import EvaluationQuestions from "@/components/workbench/EvaluationQuestions";
import ExceptionPanel from "@/components/workbench/ExceptionPanel";
import FindingsList from "@/components/workbench/FindingsList";
import ProcessingPanel from "@/components/workbench/ProcessingPanel";
import {
  EmptyState,
  Field,
  JsonBlock,
  Mono,
  Notice,
  PageHeader,
  Panel,
  SimulatedLabel,
  Table,
  Td,
  Th,
} from "@/components/workbench/parts";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import {
  auditForEvaluation,
  decisionsFor,
  groupBy,
} from "@/lib/workbenchSelectors";
import {
  APPLICABILITY_META,
  COMPLETENESS_META,
  DECISION_META,
  OUTCOME_META,
  PROCESSING_META,
  VERSION_STATUS_META,
  formatDate,
  formatDateTime,
  metaFor,
} from "@/lib/workbench";

export const Route = createFileRoute("/evaluations/$evaluationId")({
  component: EvaluationDetailPage,
  head: () => ({
    meta: [
      { title: "Evaluation detail · Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Rule version applied, context, frozen input set, applicability, evaluation, findings, exceptions, decision and audit provenance.",
      },
    ],
  }),
});

function EvaluationDetailPage() {
  const { evaluationId } = Route.useParams();
  const { data, loading, reload } = useWorkbenchData();

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">
        Loading evaluation…
      </div>
    );
  }
  if (!data) return <Notice tone="rose">The evaluation could not be loaded.</Notice>;

  const evaluation = data.RuleEvaluation.find((e) => e.id === evaluationId);
  if (!evaluation) {
    return (
      <div className="space-y-4">
        <PageHeader title="Evaluation not found" description="This evaluation record does not exist." />
        <Link to="/evaluations" className="text-[13px] underline underline-offset-2">
          Back to the evaluation queue
        </Link>
      </div>
    );
  }

  const ruleVersion = data.RuleVersion.find(
    (v) => v.rule_version_id === evaluation.rule_version_id,
  );
  const rule = ruleVersion
    ? data.RuleDefinition.find((r) => r.rule_id === ruleVersion.rule_id)
    : null;
  const context = data.RuleContext.find((c) => c.context_id === evaluation.context_id);
  const inputSet = data.RuleInputSet.find((i) => i.input_set_id === evaluation.input_set_id);
  const applicability = data.RuleApplicability.find(
    (a) => a.applicability_id === evaluation.applicability_id,
  );
  const findings = groupBy(data.EvaluationFinding, "evaluation_id")[evaluation.evaluation_id] || [];
  const exceptions =
    groupBy(data.EvaluationException, "evaluation_id")[evaluation.evaluation_id] || [];
  const decisions = decisionsFor(data, evaluation.evaluation_id);
  const audit = auditForEvaluation(data, evaluation, [
    ...findings.map((f) => f.finding_id),
    ...exceptions.map((x) => x.exception_id),
    ...decisions.map((d) => d.decision_id),
  ]);

  const authorising = decisions.filter((d) => d.decision === "authorise_downstream_state");
  const outcomeMeta = evaluation.outcome ? metaFor(OUTCOME_META, evaluation.outcome) : null;
  const processingMeta = metaFor(PROCESSING_META, evaluation.processing_status);

  const answers = [
    {
      question: "Which rule version was used?",
      answer: ruleVersion
        ? `${rule ? rule.rule_code : ruleVersion.rule_id} ${ruleVersion.version_label} (${ruleVersion.rule_version_id}).`
        : evaluation.rule_version_id,
    },
    {
      question: "Did that rule apply?",
      answer: applicability
        ? `${applicability.applicability_outcome}. ${applicability.explanation}`
        : "Applicability has not been established for this evaluation.",
    },
    {
      question: "What exact inputs were considered?",
      answer: inputSet
        ? `Frozen input set ${inputSet.input_set_id}, captured ${formatDateTime(inputSet.captured_at)} by ${inputSet.captured_by_or_process}. Inputs: ${Object.keys(inputSet.input_snapshot || {}).join(", ") || "none"}${(inputSet.evidence_references || []).length ? `; evidence: ${inputSet.evidence_references.map((e) => e.reference).join(", ")}` : ""}.`
        : "No frozen input set is referenced.",
    },
    {
      question: "What did the evaluation conclude?",
      answer: outcomeMeta
        ? `${outcomeMeta.label}. ${evaluation.explanation}`
        : `No outcome was produced. Processing status: ${processingMeta.label}.`,
    },
    {
      question: "What remained uncertain?",
      answer: evaluation.uncertainty_or_limitations || "Nothing further was recorded as uncertain.",
    },
    {
      question: "Was the result machine/system-generated?",
      answer: evaluation.machine_generated
        ? `Yes — produced by the simulated deterministic processor (${evaluation.evaluation_method}) by ${evaluation.evaluated_by_or_process}. It is not authority.`
        : "No — recorded as a human-produced evaluation.",
    },
    {
      question: "Who had authority to decide what happened afterwards?",
      answer: decisions.length
        ? decisions
            .map((d) => `${d.decision_maker} (${d.authority_or_role}) recorded "${d.decision}"`)
            .join("; ")
        : ruleVersion && ruleVersion.human_authority_required
          ? "No decision recorded. This rule version requires human authority; a system or process actor cannot record it."
          : "No decision recorded. Authority has not yet been exercised.",
    },
    {
      question: "What downstream state was authorised?",
      answer: authorising.length
        ? authorising
            .map(
              (d) =>
                `${d.context_id} authorised by decision ${d.decision_id} under rule version ${d.rule_version_id}, input set ${evaluation.input_set_id} and evaluation ${evaluation.evaluation_id}.`,
            )
            .join(" ")
        : "None. No downstream state was authorised by this evaluation.",
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        reference={`${evaluation.evaluation_id} · ${evaluation.context_id}`}
        title="Evaluation detail"
        description="Rule version applied · context · frozen input set · applicability · evaluation · findings · exceptions · authorised decision · audit provenance."
        actions={
          <>
            <Badge tone={processingMeta.tone}>{processingMeta.label}</Badge>
            {outcomeMeta ? <Badge tone={outcomeMeta.tone}>{outcomeMeta.label}</Badge> : null}
            <Link
              to="/evaluations"
              className="rounded border border-border bg-card px-2.5 py-1.5 text-[12.5px] hover:bg-muted"
            >
              Queue
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Rule version applied" className="lg:col-span-1">
          {ruleVersion ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[12px] font-medium">{ruleVersion.version_label}</span>
                <Badge tone={metaFor(VERSION_STATUS_META, ruleVersion.status).tone}>
                  {ruleVersion.status}
                </Badge>
              </div>
              <Field label="Rule" mono>
                {rule ? rule.rule_code : ruleVersion.rule_id} · {rule ? rule.rule_name : ""}
              </Field>
              <Field label="Rule version id" mono>
                {ruleVersion.rule_version_id}
              </Field>
              <Field label="Effective period" mono>
                {formatDate(ruleVersion.effective_from)} → {formatDate(ruleVersion.effective_until)}
              </Field>
              <Field label="Human authority required" mono>
                {ruleVersion.human_authority_required ? "yes" : "no"}
              </Field>
              <Field label="Rule statement">{ruleVersion.rule_statement}</Field>
              {rule ? (
                <Link
                  to="/rules/$ruleId"
                  params={{ ruleId: rule.id }}
                  className="inline-block text-[12px] underline underline-offset-2"
                >
                  Open rule lineage
                </Link>
              ) : null}
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                This evaluation cites exactly this version. A later version never rewrites it.
              </p>
            </div>
          ) : (
            <EmptyState>Rule version record missing.</EmptyState>
          )}
        </Panel>

        <Panel title="Context" className="lg:col-span-1">
          {context ? (
            <div className="space-y-3">
              <Field label="External reference" mono>
                {context.external_reference}
              </Field>
              <Field label="Context type" mono>
                {context.context_type}
              </Field>
              <Field label="Context id" mono>
                {context.context_id}
              </Field>
              <Field label="Summary">{context.context_summary}</Field>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Recorded operational state
                </div>
                <JsonBlock className="mt-1" value={context.current_operational_state} />
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Demonstration boundary only. Changes to this state never alter this evaluation&rsquo;s
                meaning; the frozen input set is what was relied upon.
              </p>
            </div>
          ) : (
            <EmptyState>Context record missing.</EmptyState>
          )}
        </Panel>

        <Panel title="Applicability" className="lg:col-span-1">
          {applicability ? (
            <div className="space-y-3">
              <Badge
                tone={metaFor(APPLICABILITY_META, applicability.applicability_outcome).tone}
              >
                {applicability.applicability_outcome}
              </Badge>
              <Field label="Explanation">{applicability.explanation}</Field>
              <Field label="Evaluated by" mono>
                {applicability.evaluated_by_or_process}
              </Field>
              <Field label="Evaluated at" mono>
                {formatDateTime(applicability.evaluated_at)}
              </Field>
              <Field label="Applicability id" mono>
                {applicability.applicability_id}
              </Field>
              <Field label="Input set referenced" mono>
                {applicability.input_set_id}
              </Field>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Applicability is established before rule evaluation. A rule that does not apply here is
                a legitimate outcome, not a failure.
              </p>
            </div>
          ) : (
            <EmptyState>Applicability has not been established.</EmptyState>
          )}
        </Panel>
      </div>

      <Panel
        title="Frozen input set"
        subtitle="The exact inputs, evidence and state this evaluation relied upon. An evaluation never mutates its own input set."
        actions={
          inputSet ? (
            <Badge tone={metaFor(COMPLETENESS_META, inputSet.completeness_status).tone}>
              {inputSet.completeness_status}
            </Badge>
          ) : null
        }
      >
        {inputSet ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Input set id" mono>
                {inputSet.input_set_id}
              </Field>
              <Field label="Captured at" mono>
                {formatDateTime(inputSet.captured_at)}
              </Field>
              <Field label="Captured by / process" mono>
                {inputSet.captured_by_or_process}
              </Field>
              <Field label="Rule version" mono>
                {inputSet.rule_version_id}
              </Field>
            </div>
            <Field label="Provenance notes">{inputSet.provenance_notes}</Field>
            <div className="grid gap-3 lg:grid-cols-2">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Input snapshot (frozen)
                </div>
                <JsonBlock className="mt-1" value={inputSet.input_snapshot} />
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Evidence references
                </div>
                {(inputSet.evidence_references || []).length ? (
                  <Table className="mt-1">
                    <thead>
                      <tr>
                        <Th>Type</Th>
                        <Th>Reference</Th>
                        <Th>Status</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {inputSet.evidence_references.map((ev) => (
                        <tr key={ev.reference}>
                          <Td>
                            <Mono className="text-[11px]">{ev.evidence_type}</Mono>
                          </Td>
                          <Td>
                            <Mono className="text-[11px]">{ev.reference}</Mono>
                            <div className="text-[11px] text-muted-foreground">{ev.note}</div>
                          </Td>
                          <Td>
                            <Mono className="text-[11px]">{ev.status || "provided"}</Mono>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    No evidence references were supplied.
                  </p>
                )}
                <div className="mt-2 font-mono text-[10px] text-muted-foreground">
                  state references: {(inputSet.state_references || []).join(", ") || "—"}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState>No frozen input set is referenced by this evaluation.</EmptyState>
        )}
      </Panel>

      <Panel
        title="Evaluation"
        subtitle="What the frozen evidence and state indicate under this exact rule version. It is not a decision."
        actions={<SimulatedLabel />}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {outcomeMeta ? (
              <Badge tone={outcomeMeta.tone}>{outcomeMeta.label}</Badge>
            ) : (
              <span className="font-mono text-[11px] text-muted-foreground">no outcome produced</span>
            )}
            <Badge tone={processingMeta.tone}>{processingMeta.label}</Badge>
            <Badge tone={evaluation.machine_generated ? "stone" : "indigo"}>
              {evaluation.machine_generated ? "machine generated" : "human recorded"}
            </Badge>
            <Mono className="text-[10.5px] text-muted-foreground">{evaluation.evaluation_method}</Mono>
          </div>
          <Field label="Explanation">{evaluation.explanation}</Field>
          <Field label="Uncertainty or limitations">{evaluation.uncertainty_or_limitations}</Field>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Evaluated by" mono>
              {evaluation.evaluated_by_or_process}
            </Field>
            <Field label="Evaluated at" mono>
              {formatDateTime(evaluation.evaluated_at)}
            </Field>
            <Field label="Evaluation id" mono>
              {evaluation.evaluation_id}
            </Field>
            <Field label="Superseded by" mono>
              {evaluation.superseded_by_evaluation_id}
            </Field>
          </div>
          <Notice tone="stone">
            SIMULATED EVALUATION OUTPUT – NOT AN EXTERNAL RULE ENGINE OR AI DETERMINATION. This outcome
            does not translate into downstream authorised state on its own.
          </Notice>
        </div>
      </Panel>

      <Panel
        title={`Findings (${findings.length})`}
        subtitle="Individual findings discovered during the evaluation. Severity appears only where the rule version defined it."
        dense
      >
        <FindingsList findings={findings} />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <DecisionPanel
          evaluation={evaluation}
          ruleVersion={ruleVersion}
          decisions={decisions}
          onChanged={reload}
        />
        <ExceptionPanel evaluation={evaluation} exceptions={exceptions} onChanged={reload} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ProcessingPanel
          evaluation={evaluation}
          ruleVersion={ruleVersion}
          context={context}
          inputSet={inputSet}
          onChanged={reload}
        />

        <Panel
          title="Governed downstream state"
          subtitle="Only an authorised decision can produce consequence. Every entry is traceable to context, rule version, input set, evaluation and decision."
        >
          {authorising.length ? (
            <div className="space-y-2">
              {authorising.map((decision) => (
                <div key={decision.decision_id} className="rounded border border-emerald-200 bg-emerald-50/50 px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={metaFor(DECISION_META, decision.decision).tone}>
                      {decision.decision}
                    </Badge>
                    <Mono className="text-[10.5px] text-muted-foreground">
                      {decision.decision_id}
                    </Mono>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed">{decision.decision_reason}</p>
                  <div className="mt-1.5 space-y-0.5 font-mono text-[10px] text-muted-foreground">
                    <div>context: {decision.context_id}</div>
                    <div>rule version: {decision.rule_version_id}</div>
                    <div>input set: {evaluation.input_set_id}</div>
                    <div>evaluation: {evaluation.evaluation_id}</div>
                    <div>decision: {decision.decision_id}</div>
                    <div>
                      authority: {decision.decision_maker} · {decision.authority_or_role}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState>
              No downstream state has been authorised. The evaluation alone has no effect.
            </EmptyState>
          )}
        </Panel>
      </div>

      <EvaluationQuestions answers={answers} />

      <Panel
        title="Audit / provenance for this evaluation"
        subtitle="Every lifecycle action is recorded, distinguishing human action from system or process evaluation."
        dense
      >
        <AuditTrail events={audit} />
      </Panel>
    </div>
  );
}