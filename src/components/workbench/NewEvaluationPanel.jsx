import { useEffect, useState } from "react";
import { Notice, Panel, SimulatedLabel } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { runEvaluation } from "@/lib/workbenchApi";

export default function NewEvaluationPanel({ data, onCreated }) {
  const { meta } = useRole();
  const activeVersions = (data.RuleVersion || []).filter((v) => v.status === "active");
  const [contextId, setContextId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [snapshotText, setSnapshotText] = useState("{}");
  const [evidenceText, setEvidenceText] = useState("[]");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedContext = (data.RuleContext || []).find((c) => c.context_id === contextId);

  useEffect(() => {
    if (selectedContext) {
      setSnapshotText(JSON.stringify(selectedContext.current_operational_state || {}, null, 2));
    }
  }, [contextId]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!contextId || !versionId) {
      setError("Select a context and an active rule version.");
      return;
    }
    let snapshot;
    let evidence;
    try {
      snapshot = JSON.parse(snapshotText || "{}");
      evidence = JSON.parse(evidenceText || "[]");
    } catch {
      setError("The frozen input snapshot or the evidence list is not valid JSON.");
      return;
    }
    setBusy(true);
    try {
      const ruleVersion = activeVersions.find((v) => v.rule_version_id === versionId);
      const result = await runEvaluation({
        context: selectedContext,
        ruleVersion,
        ruleId: ruleVersion.rule_id,
        snapshot,
        evidence,
        capturedBy: meta.label,
      });
      if (result.evaluation) {
        setMessage(
          `Input set frozen, applicability recorded as "${result.applicability.applicability_outcome}", evaluation ${result.evaluation.evaluation_id} completed with outcome "${result.evaluation.outcome}".`,
        );
      } else {
        setMessage(
          `Input set frozen and applicability recorded as "${result.applicability.applicability_outcome}". No evaluation was created — applicability must be established before an evaluation proceeds.`,
        );
      }
      await onCreated(result);
    } catch (err) {
      setError(err.message || "The evaluation could not be run.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Run a simulated evaluation"
      subtitle="Freezes a new input set, evaluates applicability separately, then evaluates the rule version against that frozen set. Output is simulated and carries no authority."
      actions={<SimulatedLabel />}
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Context
            </span>
            <select
              value={contextId}
              onChange={(e) => setContextId(e.target.value)}
              className="mt-1 h-8 w-full rounded border border-border bg-background px-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select a context…</option>
              {(data.RuleContext || []).map((c) => (
                <option key={c.context_id} value={c.context_id}>
                  {c.external_reference} · {c.context_type}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Active rule version
            </span>
            <select
              value={versionId}
              onChange={(e) => setVersionId(e.target.value)}
              className="mt-1 h-8 w-full rounded border border-border bg-background px-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select a rule version…</option>
              {activeVersions.map((v) => (
                <option key={v.rule_version_id} value={v.rule_version_id}>
                  {v.rule_id} · {v.version_label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-2.5 lg:grid-cols-2">
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Frozen input snapshot (JSON)
            </span>
            <textarea
              value={snapshotText}
              onChange={(e) => setSnapshotText(e.target.value)}
              rows={6}
              className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 font-mono text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Evidence references (JSON array)
            </span>
            <textarea
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              rows={6}
              className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 font-mono text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
        {error ? <Notice tone="rose">{error}</Notice> : null}
        {message ? <Notice tone="emerald">{message}</Notice> : null}
        <button
          type="submit"
          disabled={busy}
          className="rounded bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
        >
          {busy ? "Evaluating…" : "Freeze input set & evaluate"}
        </button>
      </form>
    </Panel>
  );
}