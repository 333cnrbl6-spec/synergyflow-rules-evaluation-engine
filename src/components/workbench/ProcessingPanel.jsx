import { useState } from "react";
import Badge from "@/components/workbench/Badge";
import { Notice, Panel } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { PROCESSING_META, metaFor } from "@/lib/workbench";
import { escalateToManualReview, reEvaluate, retryEvaluation } from "@/lib/workbenchApi";

export default function ProcessingPanel({
  evaluation,
  ruleVersion,
  context,
  inputSet,
  onChanged,
}) {
  const { role, meta } = useRole();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [snapshotText, setSnapshotText] = useState(
    inputSet ? JSON.stringify(inputSet.input_snapshot || {}, null, 2) : "{}",
  );

  const status = evaluation.processing_status;
  const metaInfo = metaFor(PROCESSING_META, status);
  const retryable = ["failed", "retry_pending", "manual_review_required"].includes(status);
  const canRetry = role === "evaluator" || role === "administrator";
  const canEscalate = role === "reviewer" || role === "administrator";

  async function act(fn) {
    setError("");
    setBusy(true);
    try {
      await fn();
      await onChanged();
    } catch (err) {
      setError(err.message || "The action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitReEvaluate(event) {
    event.preventDefault();
    setError("");
    let parsed;
    try {
      parsed = JSON.parse(snapshotText);
    } catch {
      setError("The corrected input snapshot is not valid JSON.");
      return;
    }
    setBusy(true);
    try {
      await reEvaluate({
        evaluation,
        context,
        ruleVersion,
        ruleId: ruleVersion.rule_id,
        snapshot: parsed,
        evidence: inputSet ? inputSet.evidence_references : [],
        capturedBy: meta.label,
        provenanceNotes:
          "New governed input set frozen by a reviewer to correct the state previously supplied. The original input set is unchanged.",
      });
      setOpen(false);
      await onChanged();
    } catch (err) {
      setError(err.message || "The re-evaluation could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Processing & recovery"
      subtitle="A failed evaluation remains visible. Retrying transitions this same evaluation record; it never creates a duplicate completed evaluation."
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={metaInfo.tone}>{metaInfo.label}</Badge>
        <span className="font-mono text-[10.5px] text-muted-foreground">
          method: {evaluation.evaluation_method}
        </span>
        <span className="font-mono text-[10.5px] text-muted-foreground">
          machine generated: {evaluation.machine_generated ? "yes" : "no"}
        </span>
      </div>

      {status === "completed" ? (
        <Notice className="mt-2.5" tone="stone">
          Processing completed. Retry does not apply to a completed evaluation — a genuine
          re-evaluation creates a new evaluation that supersedes this one, and this record stays
          visible.
        </Notice>
      ) : null}

      {retryable ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={busy || !canRetry}
            onClick={() =>
              act(() =>
                retryEvaluation({
                  evaluation,
                  ruleVersion,
                  inputSet,
                  actorReference: meta.label,
                }),
              )
            }
            className="rounded bg-primary px-2.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? "Working…" : "Retry processing"}
          </button>
          {status !== "manual_review_required" ? (
            <button
              type="button"
              disabled={busy || !canEscalate}
              onClick={() =>
                act(() =>
                  escalateToManualReview({
                    evaluation,
                    actorReference: meta.label,
                    reason: "Automated processing will not be retried; escalated for human inspection.",
                  }),
                )
              }
              className="rounded border border-border px-2.5 py-1.5 text-[12px] hover:bg-muted disabled:opacity-40"
            >
              Escalate to manual review
            </button>
          ) : null}
        </div>
      ) : null}

      {role === "reviewer" ? (
        <div className="mt-3 border-t border-border pt-3">
          {open ? (
            <form onSubmit={submitReEvaluate} className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Correct the input state and re-evaluate
              </div>
              <textarea
                value={snapshotText}
                onChange={(e) => setSnapshotText(e.target.value)}
                rows={7}
                className="w-full rounded border border-border bg-background px-2 py-1.5 font-mono text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-primary px-2.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
                >
                  Freeze new input set & evaluate
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded border border-border px-2.5 py-1.5 text-[12px]"
                >
                  Cancel
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                A new RuleInputSet is frozen. This evaluation is marked superseded by the new one;
                it is never rewritten.
              </p>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded border border-border px-2.5 py-1.5 text-[12px] hover:bg-muted"
            >
              Correct input / re-evaluate
            </button>
          )}
        </div>
      ) : null}

      {error ? <Notice className="mt-2.5" tone="rose">{error}</Notice> : null}
    </Panel>
  );
}