import { useState } from "react";
import Badge from "@/components/workbench/Badge";
import { Notice, Table, Td, Th } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { EXCEPTION_META, formatDateTime, metaFor } from "@/lib/workbench";
import { resolveException } from "@/lib/workbenchApi";

export default function ExceptionRow({ exception, evaluation, onChanged }) {
  const { role, meta } = useRole();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const canResolve = role === "reviewer" && ["open", "under_review"].includes(exception.status);

  async function resolve(status) {
    setError("");
    setBusy(true);
    try {
      await resolveException({
        exception,
        status,
        reason,
        actorReference: meta.label,
        actorType: meta.actor,
        role,
      });
      setOpen(false);
      setReason("");
      await onChanged();
    } catch (err) {
      setError(err.message || "The exception could not be resolved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <Td>
        <Badge tone={metaFor(EXCEPTION_META, exception.status).tone}>{exception.status}</Badge>
        <div className="mt-1 font-mono text-[10px] text-muted-foreground">
          {exception.exception_id}
        </div>
      </Td>
      <Td>
        <div className="font-mono text-[11.5px]">{exception.exception_type}</div>
        <div className="mt-1 font-mono text-[10px] text-muted-foreground">
          {exception.rule_version_id}
        </div>
        <div className="font-mono text-[10px] text-muted-foreground">{exception.context_id}</div>
      </Td>
      <Td className="max-w-[26rem] text-[12.5px] leading-relaxed">{exception.description}</Td>
      <Td>
        <div className="font-mono text-[10.5px]">{exception.requested_by}</div>
        <div className="font-mono text-[10px] text-muted-foreground">
          {formatDateTime(exception.requested_at)}
        </div>
      </Td>
      <Td className="max-w-[20rem]">
        {exception.resolution_reason ? (
          <div>
            <div className="font-mono text-[10.5px] text-foreground">{exception.resolved_by}</div>
            <div className="font-mono text-[10px] text-muted-foreground">
              {formatDateTime(exception.resolved_at)}
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
              {exception.resolution_reason}
            </p>
          </div>
        ) : (
          <span className="text-[12px] text-muted-foreground">Not yet resolved</span>
        )}
      </Td>
      <Td className="w-[220px]">
        {canResolve ? (
          open ? (
            <div className="space-y-1.5">
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Resolution reason (required)"
                className="w-full rounded border border-border bg-background px-2 py-1.5 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap gap-1">
                {["approved", "rejected", "resolved", "withdrawn"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={busy || !reason.trim()}
                    onClick={() => resolve(status)}
                    className="rounded border border-border px-1.5 py-1 font-mono text-[10px] hover:bg-muted disabled:opacity-40"
                  >
                    {status}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded px-1.5 py-1 font-mono text-[10px] text-muted-foreground"
                >
                  cancel
                </button>
              </div>
              {error ? <Notice tone="rose">{error}</Notice> : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded border border-border px-2 py-1 font-mono text-[10.5px] hover:bg-muted"
            >
              review / resolve
            </button>
          )
        ) : (
          <span className="font-mono text-[10.5px] text-muted-foreground">
            {role === "reviewer" ? "resolved" : "reviewer only"}
          </span>
        )}
        {evaluation ? (
          <div className="mt-1.5 font-mono text-[10px] text-muted-foreground">
            eval: {exception.evaluation_id}
          </div>
        ) : null}
      </Td>
    </tr>
  );
}