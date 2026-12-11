import { useState } from "react";
import Badge from "@/components/workbench/Badge";
import { EmptyState, Field, Notice, Panel } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { DECISION_META, formatDateTime, metaFor } from "@/lib/workbench";
import { recordDecision } from "@/lib/workbenchApi";

const OPTIONS = [
  "accept_evaluation",
  "reject_evaluation",
  "request_more_information",
  "approve_exception",
  "reject_exception",
  "authorise_downstream_state",
  "hold",
  "superseded",
];

export default function DecisionPanel({ evaluation, ruleVersion, decisions, onChanged }) {
  const { role, meta } = useRole();
  const [decision, setDecision] = useState("hold");
  const [reason, setReason] = useState("");
  const [basis, setBasis] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const humanRequired = Boolean(ruleVersion && ruleVersion.human_authority_required);
  const blocked = role !== "reviewer";
  const list = decisions || [];

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await recordDecision({
        evaluation,
        ruleVersion,
        decision,
        reason,
        authorityBasis: basis,
        role,
        actorReference: meta.label,
      });
      setReason("");
      setBasis("");
      await onChanged();
    } catch (err) {
      setError(err.message || "The decision could not be recorded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Authorised decision"
      subtitle="A decision alone determines consequence. It is never derived automatically from an evaluation outcome."
    >
      {list.length ? (
        <div className="mb-4 divide-y divide-border rounded border border-border">
          {list.map((item) => (
            <div key={item.id || item.decision_id} className="px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={metaFor(DECISION_META, item.decision).tone}>{item.decision}</Badge>
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  {item.decision_id}
                </span>
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  {formatDateTime(item.decision_timestamp)}
                </span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-foreground">
                {item.decision_reason}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
                <span>by: {item.decision_maker}</span>
                <span>role: {item.authority_or_role}</span>
                <span>basis: {item.authority_basis}</span>
              </div>
              {item.superseded_by_decision_id ? (
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                  superseded by: {item.superseded_by_decision_id}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>No authorised decision has been recorded for this evaluation.</EmptyState>
      )}

      {blocked ? (
        <Notice tone="amber">
          {meta.actor !== "human" ? (
            <>
              Acting as <strong>{meta.label}</strong> — a machine/system process cannot record an
              authorised decision
              {humanRequired ? ", and this rule version requires human authority" : ""}. Switch to the
              Reviewer / Authorised Decision Maker role to decide.
            </>
          ) : (
            <>
              Acting as <strong>{meta.label}</strong> — only the Reviewer / Authorised Decision Maker
              may record an authorised decision in this demonstration.
            </>
          )}
        </Notice>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-2.5 rounded border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Record decision as {meta.label}
            </span>
            {humanRequired ? (
              <Badge tone="indigo">human authority required by this version</Badge>
            ) : null}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-[220px_1fr]">
            <select
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 font-mono text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <input
              value={basis}
              onChange={(e) => setBasis(e.target.value)}
              placeholder="Authority basis (optional)"
              className="h-8 rounded border border-border bg-background px-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Reason (required for consequential decisions)"
            className="w-full rounded border border-border bg-background px-2 py-1.5 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {error ? <Notice tone="rose">{error}</Notice> : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Recorded against {evaluation.rule_version_id} · input set {evaluation.input_set_id}
            </span>
            <button
              type="submit"
              disabled={busy || !reason.trim()}
              className="rounded bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Recording…" : "Record decision"}
            </button>
          </div>
        </form>
      )}
    </Panel>
  );
}