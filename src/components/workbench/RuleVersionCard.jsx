import Badge from "@/components/workbench/Badge";
import { Field, JsonBlock } from "@/components/workbench/parts";
import { cn } from "@/lib/utils";
import { VERSION_STATUS_META, formatDate, formatDateTime, metaFor } from "@/lib/workbench";

export default function RuleVersionCard({ version, isCurrent, actions }) {
  return (
    <div
      className={cn(
        "rounded-md border bg-card",
        isCurrent ? "border-foreground/30 shadow-[0_0_0_1px_rgba(15,23,42,0.06)]" : "border-border",
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-[14px] font-semibold tracking-tight">
            {version.version_label}
          </span>
          <Badge tone={metaFor(VERSION_STATUS_META, version.status).tone}>{version.status}</Badge>
          {isCurrent ? (
            <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              current
            </span>
          ) : null}
          <span className="font-mono text-[10.5px] text-muted-foreground">
            {version.rule_version_id}
          </span>
        </div>
        {actions}
      </header>
      <div className="space-y-3 p-4">
        <Field label="Rule statement">{version.rule_statement}</Field>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Effective from" mono>
            {formatDate(version.effective_from)}
          </Field>
          <Field label="Effective until" mono>
            {formatDate(version.effective_until)}
          </Field>
          <Field label="Human authority required" mono>
            {version.human_authority_required ? "yes" : "no"}
          </Field>
          <Field label="Supersedes" mono>
            {version.supersedes_rule_version_id}
          </Field>
          <Field label="Created by" mono>
            {version.created_by}
          </Field>
          <Field label="Created at" mono>
            {formatDateTime(version.created_at)}
          </Field>
        </div>
        <Field label="Change reason / supersession">{version.change_reason}</Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Required inputs" mono>
            {(version.required_inputs || []).join(", ")}
          </Field>
          <Field label="Required evidence types" mono>
            {(version.required_evidence_types || []).join(", ")}
          </Field>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Applicability definition
          </div>
          <JsonBlock className="mt-1" value={version.applicability_definition} />
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Evaluation definition
          </div>
          <JsonBlock className="mt-1" value={version.evaluation_definition} />
        </div>
      </div>
    </div>
  );
}