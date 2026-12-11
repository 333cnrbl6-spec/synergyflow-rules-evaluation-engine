import Badge from "@/components/workbench/Badge";
import { EmptyState } from "@/components/workbench/parts";
import { ACTOR_META, formatDateTime, metaFor } from "@/lib/workbench";

export default function AuditTrail({ events }) {
  if (!events || !events.length) {
    return <EmptyState>No audit events recorded.</EmptyState>;
  }
  return (
    <ol className="divide-y divide-border">
      {events.map((event) => (
        <li key={event.id || event.audit_event_id} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row">
          <div className="w-full shrink-0 font-mono text-[10.5px] leading-snug text-muted-foreground sm:w-[136px]">
            {formatDateTime(event.timestamp)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={metaFor(ACTOR_META, event.actor_type).tone}>{event.actor_type}</Badge>
              <span className="font-mono text-[11.5px] text-foreground">{event.event_type}</span>
              {event.record_type ? (
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  · {event.record_type}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-foreground">{event.summary}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
              <span>actor: {event.actor_reference || "—"}</span>
              {event.rule_version_id ? <span>version: {event.rule_version_id}</span> : null}
              {event.context_id ? <span>context: {event.context_id}</span> : null}
              {event.record_id ? <span>record: {event.record_id}</span> : null}
            </div>
            {event.provenance_notes ? (
              <p className="mt-1 text-[11.5px] italic leading-relaxed text-muted-foreground">
                {event.provenance_notes}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}