import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import Badge from "@/components/workbench/Badge";
import RuleVersionCard from "@/components/workbench/RuleVersionCard";
import {
  EmptyState,
  Field,
  Mono,
  Notice,
  PageHeader,
  Panel,
} from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { currentVersionOf, versionsOfRule } from "@/lib/workbenchSelectors";
import { RULE_STATUS_META, formatDateTime, metaFor } from "@/lib/workbench";
import { activateRuleVersion } from "@/lib/workbenchApi";

export const Route = createFileRoute("/rules/$ruleId")({
  component: RuleDetailPage,
  head: () => ({
    meta: [
      { title: "Rule detail & version history · Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Stable rule definition, current version, preserved prior versions and supersession history.",
      },
    ],
  }),
});

function RuleDetailPage() {
  const { ruleId } = Route.useParams();
  const navigate = useNavigate();
  const { role, meta } = useRole();
  const { data, loading, reload } = useWorkbenchData();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const rule = data ? data.RuleDefinition.find((r) => r.id === ruleId) : null;

  async function activate(version) {
    setError("");
    setBusy(version.rule_version_id);
    try {
      await activateRuleVersion({ rule, version, actorReference: meta.label });
      await reload();
    } catch (err) {
      setError(err.message || "The version could not be activated.");
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">
        Loading rule lineage…
      </div>
    );
  }

  if (!rule) {
    return (
      <div className="space-y-4">
        <PageHeader title="Rule not found" description="This rule definition does not exist." />
        <Link to="/rules" className="text-[13px] underline underline-offset-2">
          Back to the rule library
        </Link>
      </div>
    );
  }

  const versions = versionsOfRule(data, rule.rule_id).slice().reverse();
  const current = currentVersionOf(data, rule);
  const prior = versions.filter((v) => v.rule_version_id !== (current && current.rule_version_id));
  const canAuthor = role === "rule_author" || role === "administrator";

  return (
    <div className="space-y-6">
      <PageHeader
        reference={`${rule.rule_code} · ${rule.rule_id}`}
        title={rule.rule_name}
        description={rule.description}
        actions={
          <>
            <Link
              to="/rules"
              className="rounded border border-border bg-card px-2.5 py-1.5 text-[12.5px] hover:bg-muted"
            >
              Rule library
            </Link>
            <Link
              to="/rules/new"
              search={{ ruleId: rule.rule_id }}
              className="rounded bg-primary px-2.5 py-1.5 text-[12.5px] font-medium text-primary-foreground"
            >
              Draft a new version
            </Link>
          </>
        }
      />

      {error ? <Notice tone="rose">{error}</Notice> : null}

      <Panel title="Stable rule definition" subtitle="The identity that persists across every version.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Rule code" mono>
            {rule.rule_code}
          </Field>
          <Field label="Rule family" mono>
            {rule.rule_family}
          </Field>
          <Field label="Governing context type" mono>
            {rule.governing_context_type}
          </Field>
          <Field label="Status">
            <Badge tone={metaFor(RULE_STATUS_META, rule.status).tone}>{rule.status}</Badge>
          </Field>
          <Field label="Owner / authority reference">{rule.owner_or_authority_reference}</Field>
          <Field label="Current version id" mono>
            {rule.current_version_id}
          </Field>
          <Field label="Created at" mono>
            {formatDateTime(rule.created_at)}
          </Field>
          <Field label="Version count" mono>
            {versions.length}
          </Field>
        </div>
      </Panel>

      <Panel
        title="Version lineage"
        subtitle="Historical rule versions are preserved. An evaluation keeps citing the version that existed when it was made."
      >
        <div className="flex flex-wrap items-center gap-2">
          {versions
            .slice()
            .reverse()
            .map((v, index) => (
              <span key={v.rule_version_id} className="flex items-center gap-2">
                {index > 0 ? <span className="text-[12px] text-muted-foreground">→</span> : null}
                <span
                  className={
                    v.rule_version_id === (current && current.rule_version_id)
                      ? "rounded border border-foreground/30 bg-primary px-2 py-1 font-mono text-[11px] text-primary-foreground"
                      : v.status === "draft"
                        ? "rounded border border-dashed border-border px-2 py-1 font-mono text-[11px] text-muted-foreground"
                        : "rounded border border-border bg-muted/50 px-2 py-1 font-mono text-[11px] text-foreground"
                  }
                >
                  {v.version_label}
                </span>
              </span>
            ))}
          {!versions.length ? (
            <span className="text-[12.5px] text-muted-foreground">No versions recorded.</span>
          ) : null}
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
          A newer version never rewrites an older one. Substantive amendments create a new version with
          a supersession link and a change reason; the prior version keeps its own statement,
          definitions and effective period.
        </p>
      </Panel>

      <div>
        <h2 className="mb-2 font-heading text-[12px] font-semibold uppercase tracking-[0.12em]">
          Current rule version
        </h2>
        {current ? (
          <RuleVersionCard
            version={current}
            isCurrent
            actions={
              current.status === "draft" && canAuthor ? (
                <button
                  type="button"
                  disabled={busy === current.rule_version_id}
                  onClick={() => activate(current)}
                  className="rounded border border-border px-2 py-1 font-mono text-[10.5px] hover:bg-muted disabled:opacity-40"
                >
                  {busy === current.rule_version_id ? "activating…" : "activate version"}
                </button>
              ) : null
            }
          />
        ) : (
          <EmptyState>This rule has no versions yet.</EmptyState>
        )}
      </div>

      <div>
        <h2 className="mb-2 font-heading text-[12px] font-semibold uppercase tracking-[0.12em]">
          Prior rule versions ({prior.length})
        </h2>
        <div className="space-y-3">
          {prior.map((version) => (
            <RuleVersionCard
              key={version.rule_version_id}
              version={version}
              actions={
                version.status === "draft" && canAuthor ? (
                  <button
                    type="button"
                    disabled={busy === version.rule_version_id}
                    onClick={() => activate(version)}
                    className="rounded border border-border px-2 py-1 font-mono text-[10.5px] hover:bg-muted disabled:opacity-40"
                  >
                    {busy === version.rule_version_id ? "activating…" : "activate version"}
                  </button>
                ) : (
                  <Mono className="text-[10px] text-muted-foreground">preserved</Mono>
                )
              }
            />
          ))}
          {!prior.length ? (
            <EmptyState>No prior versions. This rule has a single version.</EmptyState>
          ) : null}
        </div>
      </div>

      <Notice tone="stone">
        Creating a rule or a version does not activate it. Activation is a separate, explicit step and
        is recorded in the audit trail. This is a synthetic demonstration role model, not a production
        identity or security assurance.
      </Notice>

      <div className="text-[12.5px]">
        <button
          type="button"
          onClick={() => navigate({ to: "/evaluations" })}
          className="underline underline-offset-2 hover:text-foreground"
        >
          See evaluations that cite these versions
        </button>
      </div>
    </div>
  );
}