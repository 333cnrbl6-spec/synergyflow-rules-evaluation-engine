import { useState } from "react";
import Badge from "@/components/workbench/Badge";
import { EmptyState, Notice, Panel } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { EXCEPTION_META, formatDateTime, metaFor } from "@/lib/workbench";
import { raiseException, resolveException } from "@/lib/workbenchApi";

const TYPES = [
  "evidence_unavailable",
  "override_request",
  "uncertainty_escalation",
  "processing_failure",
  "other",
];

export default function ExceptionPanel({ evaluation, exceptions, onChanged }) {
  const { role, meta } = useRole();
  const [type, setType] = useState("override_request");
  const [description, setDescription] = useState("");
  const [resolving, setResolving] = useState(null);
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const list = exceptions || [];
  const canRaise = role === "reviewer" || role === "evaluator";
  const canResolve = role === "reviewer";

  async function submitRaise(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await raiseException({
        evaluation,
        exceptionType: type,
        description,
        actorReference: meta.label,
        actorType: meta.actor,
        role,
      });
      setDescription("");
      await onChanged();
    } catch (err) {
      setError(err.message || "The exception could not be raised.");
    } finally {
      setBusy(false);
    }
  }

  async function submitResolution(exception, status) {
    setError("");
    try {
      await resolveException({
        exception,
        status,
        reason: resolution,
        actorReference: meta.label,
        actorType: meta.actor,
        role,
      });
      setResolving(null);
      setResolution("");
      await onChanged();
    } catch (err) {
      setError(err.message || "The exception could not be resolved.");
    }
  }

  return (
    <Panel
      title="Exceptions & overrides"
      subtitle="An exception affects this evaluation and context only. It never rewrites the shared rule version."
    >
      {list.length ? (
        <div className="space-y-2">
          {list.map((item) => (
            <div key={item.id || item.exception_id} className="rounded border border-border px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={metaFor(EXCEPTION_META, item.status).tone}>{item.status}</Badge>
                <span className="font-mono text-[11px] text-foreground">{item.exception_type}</span>
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  {item.exception_id}
                </span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-foreground">
                {item.description}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
                <span>requested by: {item.requested_by}</span>
                <span>{formatDateTime(item.requested_at)}</span>
                <span>version: {item.rule_version_id}</span>
                <span>context: {item.context_id}</span>
              </div>
              {item.resolution_reason ? (
                <div className="mt-1.5 rounded bg-muted/50 px-2 py-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    resolution · {item.resolved_by} · {formatDateTime(item.resolved_at)}
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-foreground">
                    {item.resolution_reason}
                  </p>
                </div>
              ) : null}

              {canResolve && ["open", "under_review"].includes(item.status) ? (
                resolving === item.exception_id ? (
                  <div className="mt-2 space-y-1.5">
                    <textarea
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value)}
                      rows={2}
                      placeholder="Resolution reason (required)"
                      className="w-full rounded border border-border bg-background px-2 py-1.5 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {["approved", "rejected", "resolved", "withdrawn"].map((status) => (
                        <button
                          key={status}
                          type="button"
                          disabled={!resolution.trim()}
                          onClick={() => submitResolution(item, status)}
                          className="rounded border border-border px-2 py-1 font-mono text-[10.5px] hover:bg-muted disabled:opacity-40"
                        >
                          {status}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setResolving(null);
                          setResolution("");
                        }}
                        className="rounded px-2 py-1 font-mono text-[10.5px] text-muted-foreground"
                      >
                        cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setResolving(item.exception_id)}
                    className="mt-2 rounded border border-border px-2 py-1 font-mono text-[10.5px] hover:bg-muted"
                  >
                    review / resolve
                  </button>
                )
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>No exceptions or overrides recorded for this evaluation.</EmptyState>
      )}

      {error ? <Notice className="mt-3" tone="rose">{error}</Notice> : null}

      {canRaise ? (
        <form onSubmit={submitRaise} className="mt-3 space-y-2 rounded border border-border p-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Raise exception as {meta.label}
          </span>
          <div className="grid gap-2 sm:grid-cols-[220px_1fr]">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-8 rounded border border-border bg-background px-2 font-mono text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the exception and why it is needed"
              className="h-8 rounded border border-border bg-background px-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !description.trim()}
            className="rounded bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? "Raising…" : "Raise exception"}
          </button>
        </form>
      ) : (
        <Notice className="mt-3" tone="stone">
          Acting as {meta.label}: this role may inspect exceptions but not raise or resolve them.
        </Notice>
      )}
    </Panel>
  );
}