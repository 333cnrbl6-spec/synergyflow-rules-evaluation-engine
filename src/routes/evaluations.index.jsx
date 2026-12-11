import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import Badge from "@/components/workbench/Badge";
import NewEvaluationPanel from "@/components/workbench/NewEvaluationPanel";
import {
  EmptyState,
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
import { buildIndexes, decisionsFor, isAwaitingReview } from "@/lib/workbenchSelectors";
import {
  APPLICABILITY_META,
  COMPLETENESS_META,
  DECISION_META,
  OUTCOME_META,
  PROCESSING_META,
  formatDateTime,
  metaFor,
} from "@/lib/workbench";

export const Route = createFileRoute("/evaluations/")({
  component: EvaluationQueuePage,
  head: () => ({
    meta: [
      { title: "Evaluation Queue · SynergyFlow Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Contexts and rules requiring evaluation or review, with applicability, frozen inputs and outcome.",
      },
    ],
  }),
});

function EvaluationQueuePage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useWorkbenchData();
  const [showNew, setShowNew] = useState(false);

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">
        Loading evaluation records…
      </div>
    );
  }
  if (error || !data) {
    return <Notice tone="rose">The evaluation queue could not be loaded.</Notice>;
  }

  const indexes = buildIndexes(data);
  const evaluations = [...data.RuleEvaluation].sort((a, b) =>
    (a.evaluated_at || "") < (b.evaluated_at || "") ? 1 : -1,
  );

  async function handleCreated(result) {
    await reload();
    if (result.evaluation && result.evaluation.id) {
      navigate({
        to: "/evaluations/$evaluationId",
        params: { evaluationId: result.evaluation.id },
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        reference="Rule ≠ Evaluation ≠ Decision"
        title="Evaluation Queue"
        description="Each row is an evaluation of one exact rule version against one frozen input set. Indeterminate, insufficient evidence and conflicting evidence are legitimate outcomes, not system errors."
        actions={
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="rounded bg-primary px-2.5 py-1.5 text-[12.5px] font-medium text-primary-foreground"
          >
            {showNew ? "Hide evaluation form" : "Run a simulated evaluation"}
          </button>
        }
      />

      {showNew ? <NewEvaluationPanel data={data} onCreated={handleCreated} /> : null}

      <Panel
        title={`${evaluations.length} evaluations`}
        subtitle="Outcome is what the frozen evidence indicates. It never becomes authorised state on its own."
        actions={<SimulatedLabel />}
        dense
      >
        {evaluations.length ? (
          <Table>
            <thead>
              <tr>
                <Th>Evaluation</Th>
                <Th>Context</Th>
                <Th>Rule / version</Th>
                <Th>Applicability</Th>
                <Th>Inputs</Th>
                <Th>Outcome</Th>
                <Th>Machine</Th>
                <Th>Authority</Th>
                <Th>Decision</Th>
                <Th>Processing</Th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((evaluation) => {
                const context = indexes.contextById[evaluation.context_id];
                const version = indexes.versionById[evaluation.rule_version_id];
                const applicability = indexes.applicabilityById[evaluation.applicability_id];
                const inputSet = indexes.inputSetById[evaluation.input_set_id];
                const decisions = decisionsFor(data, evaluation.evaluation_id);
                const outcome = evaluation.outcome
                  ? metaFor(OUTCOME_META, evaluation.outcome)
                  : null;
                const processing = metaFor(PROCESSING_META, evaluation.processing_status);
                const lastDecision = decisions.length ? decisions[decisions.length - 1] : null;

                return (
                  <tr key={evaluation.id} className="hover:bg-muted/40">
                    <Td>
                      <Link
                        to="/evaluations/$evaluationId"
                        params={{ evaluationId: evaluation.id }}
                        className="font-mono text-[11.5px] font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
                      >
                        {evaluation.evaluation_id}
                      </Link>
                      <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {formatDateTime(evaluation.evaluated_at)}
                      </div>
                    </Td>
                    <Td>
                      <Mono className="text-[11.5px]">
                        {context ? context.external_reference : evaluation.context_id}
                      </Mono>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {context ? context.context_type : ""}
                      </div>
                    </Td>
                    <Td>
                      <Mono className="text-[11.5px]">
                        {version ? `${version.rule_id}` : evaluation.rule_version_id}
                      </Mono>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {version ? version.version_label : ""} · {evaluation.rule_version_id}
                      </div>
                    </Td>
                    <Td>
                      {applicability ? (
                        <Badge
                          tone={metaFor(APPLICABILITY_META, applicability.applicability_outcome).tone}
                        >
                          {applicability.applicability_outcome}
                        </Badge>
                      ) : (
                        <span className="font-mono text-[10.5px] text-amber-900">not established</span>
                      )}
                    </Td>
                    <Td>
                      {inputSet ? (
                        <Badge
                          tone={metaFor(COMPLETENESS_META, inputSet.completeness_status).tone}
                        >
                          {inputSet.completeness_status}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </Td>
                    <Td>
                      {outcome ? (
                        <Badge tone={outcome.tone}>{outcome.label}</Badge>
                      ) : (
                        <span className="font-mono text-[10.5px] text-muted-foreground">
                          no outcome
                        </span>
                      )}
                    </Td>
                    <Td>
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        {evaluation.machine_generated ? "system" : "human"}
                      </span>
                    </Td>
                    <Td>
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        {version && version.human_authority_required ? "human required" : "not required"}
                      </span>
                    </Td>
                    <Td>
                      {lastDecision ? (
                        <div>
                          <Badge tone={metaFor(DECISION_META, lastDecision.decision).tone}>
                            {lastDecision.decision}
                          </Badge>
                          <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            {decisions.length} decision(s)
                          </div>
                        </div>
                      ) : isAwaitingReview(data, evaluation) ? (
                        <span className="font-mono text-[10.5px] text-amber-900">awaiting review</span>
                      ) : (
                        <span className="font-mono text-[10.5px] text-muted-foreground">
                          none recorded
                        </span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={processing.tone}>{processing.label}</Badge>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState>No evaluations recorded.</EmptyState>
        )}
      </Panel>
    </div>
  );
}