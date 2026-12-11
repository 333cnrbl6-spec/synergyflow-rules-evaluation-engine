import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import AuditTrail from "@/components/workbench/AuditTrail";
import { Notice, PageHeader, Panel } from "@/components/workbench/parts";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { sortByTimestampDesc } from "@/lib/workbenchSelectors";

export const Route = createFileRoute("/audit")({
  component: AuditPage,
  head: () => ({
    meta: [
      { title: "Rule & Evaluation Audit · SynergyFlow Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Chronological audit and provenance events distinguishing human action, system evaluation, rule lifecycle, exceptions and decisions.",
      },
    ],
  }),
});

const RULE_EVENTS = ["rule_created", "rule_version_created", "rule_activated", "rule_superseded"];
const EXCEPTION_EVENTS = ["exception_raised", "exception_reviewed"];
const DECISION_EVENTS = ["decision_made", "downstream_state_authorised"];

const FILTERS = [
  { key: "all", label: "All events", match: () => true },
  { key: "human", label: "Human action", match: (e) => e.actor_type === "human" },
  { key: "process", label: "System / process", match: (e) => e.actor_type !== "human" },
  { key: "rule", label: "Rule lifecycle", match: (e) => RULE_EVENTS.includes(e.event_type) },
  { key: "exception", label: "Exceptions", match: (e) => EXCEPTION_EVENTS.includes(e.event_type) },
  { key: "decision", label: "Authority / decision", match: (e) => DECISION_EVENTS.includes(e.event_type) },
];

function AuditPage() {
  const { data, loading, error } = useWorkbenchData();
  const [filter, setFilter] = useState("all");

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">
        Loading audit events…
      </div>
    );
  }
  if (error || !data) return <Notice tone="rose">Audit events could not be loaded.</Notice>;

  const active = FILTERS.find((f) => f.key === filter) || FILTERS[0];
  const events = sortByTimestampDesc(data.RuleAuditEvent.filter(active.match));

  return (
    <div className="space-y-6">
      <PageHeader
        reference="Rule & Evaluation Audit"
        title="Audit & provenance"
        description="Every lifecycle action is recorded with its actor type, the affected record and the exact rule version and context. Historical evaluations continue to point to the rule version that existed when they were created."
        actions={<span className="font-mono text-[10.5px] text-muted-foreground">newest first</span>}
      />

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={
              filter === item.key
                ? "rounded border border-foreground/30 bg-primary px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-primary-foreground"
                : "rounded border border-border bg-card px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground"
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      <Panel
        title={`${events.length} events`}
        subtitle="Human action, system/process evaluation, rule lifecycle, exception and authority/decision events are distinguished by actor type and event type."
        dense
      >
        <AuditTrail events={events} />
      </Panel>
    </div>
  );
}