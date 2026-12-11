import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Notice, PageHeader, Panel } from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { versionsOfRule } from "@/lib/workbenchSelectors";
import { createRuleDefinition, createRuleVersion } from "@/lib/workbenchApi";

export const Route = createFileRoute("/rules/new")({
  validateSearch: (search) => ({ ruleId: search.ruleId }),
  component: NewRulePage,
  head: () => ({
    meta: [
      { title: "Draft a rule or version · Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Author a draft rule definition and draft version. Drafting never activates a rule.",
      },
    ],
  }),
});

const APPLICABILITY_TEMPLATE = {
  context_types: ["your_context_type"],
  required_context_fields: ["external_reference"],
};

const EVALUATION_TEMPLATE = {
  checks: [
    {
      id: "evidence_satisfied",
      type: "evidence_type_satisfied",
      evidence_type: "your_evidence_type",
      label: "required evidence satisfied",
    },
  ],
};

function NewRulePage() {
  const { ruleId } = Route.useSearch();
  const navigate = useNavigate();
  const { meta, role } = useRole();
  const { data, loading, reload } = useWorkbenchData();
  const prefilled = useRef(false);

  const [form, setForm] = useState({
    ruleCode: "",
    ruleName: "",
    ruleFamily: "",
    description: "",
    governingContextType: "",
    ownerReference: "",
    versionLabel: "v1",
    ruleStatement: "",
    effectiveFrom: "",
    requiredInputs: "",
    requiredEvidence: "",
    humanAuthority: true,
    applicability: JSON.stringify(APPLICABILITY_TEMPLATE, null, 2),
    evaluation: JSON.stringify(EVALUATION_TEMPLATE, null, 2),
    changeReason: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const existingRule = data && ruleId ? data.RuleDefinition.find((r) => r.rule_id === ruleId) : null;

  useEffect(() => {
    if (!data || prefilled.current) return;
    prefilled.current = true;
    if (!ruleId) return;
    const versions = versionsOfRule(data, ruleId);
    const latest = versions[versions.length - 1];
    if (!latest) return;
    setForm((current) => ({
      ...current,
      versionLabel: `v${(latest.version_number || versions.length) + 1}`,
      ruleStatement: latest.rule_statement || "",
      requiredInputs: (latest.required_inputs || []).join(", "),
      requiredEvidence: (latest.required_evidence_types || []).join(", "),
      humanAuthority: Boolean(latest.human_authority_required),
      applicability: JSON.stringify(latest.applicability_definition || {}, null, 2),
      evaluation: JSON.stringify(latest.evaluation_definition || {}, null, 2),
      changeReason: "",
    }));
  }, [data, ruleId]);

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.ruleStatement.trim() || !form.changeReason.trim() || !form.versionLabel.trim()) {
      setError("A rule statement, a version label and a change reason are required.");
      return;
    }
    let applicabilityDefinition;
    let evaluationDefinition;
    try {
      applicabilityDefinition = JSON.parse(form.applicability || "{}");
      evaluationDefinition = JSON.parse(form.evaluation || "{}");
    } catch {
      setError("The applicability or evaluation definition is not valid JSON.");
      return;
    }

    setBusy(true);
    try {
      let rule = existingRule;
      if (!rule) {
        if (!form.ruleCode.trim() || !form.ruleName.trim() || !form.ruleFamily.trim()) {
          throw new Error("A rule code, name and family are required for a new rule definition.");
        }
        rule = await createRuleDefinition({
          ruleCode: form.ruleCode.trim(),
          ruleName: form.ruleName.trim(),
          ruleFamily: form.ruleFamily.trim(),
          description: form.description.trim(),
          governingContextType: form.governingContextType.trim(),
          ownerReference: form.ownerReference.trim(),
          actorReference: meta.label,
        });
      }

      const versions = versionsOfRule(data, rule.rule_id);
      const latest = versions[versions.length - 1];

      await createRuleVersion({
        rule,
        versionLabel: form.versionLabel.trim(),
        versionNumber: (latest ? latest.version_number : 0) + 1,
        ruleStatement: form.ruleStatement.trim(),
        applicabilityDefinition,
        evaluationDefinition,
        requiredInputs: form.requiredInputs
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        requiredEvidenceTypes: form.requiredEvidence
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        humanAuthorityRequired: form.humanAuthority,
        effectiveFrom: form.effectiveFrom,
        changeReason: form.changeReason.trim(),
        supersedesRuleVersionId: latest ? latest.rule_version_id : "",
        actorReference: meta.label,
        activate: false,
      });

      await reload();
      navigate({ to: "/rules/$ruleId", params: { ruleId: rule.id } });
    } catch (err) {
      setError(err.message || "The draft could not be created.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">Loading rule records…</div>
    );
  }

  if (role !== "rule_author" && role !== "administrator") {
    return (
      <div className="space-y-4">
        <PageHeader
          reference="Rule Author"
          title="Authoring is restricted in this demonstration"
          description="Switch the acting role to Rule Author or Administrator to draft a rule or version."
        />
        <Link to="/rules" className="text-[13px] underline underline-offset-2">
          Back to the rule library
        </Link>
      </div>
    );
  }

  const inputClass =
    "mt-1 h-8 w-full rounded border border-border bg-background px-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const areaClass =
    "mt-1 w-full rounded border border-border bg-background px-2 py-1.5 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-6">
      <PageHeader
        reference={existingRule ? `New version of ${existingRule.rule_code}` : "New rule definition"}
        title={existingRule ? "Draft a new rule version" : "Draft a rule and its first version"}
        description="Drafting is not activation. A created rule or version stays in draft until an explicit activation step, which is recorded separately in the audit trail."
        actions={
          <Link
            to="/rules"
            className="rounded border border-border bg-card px-2.5 py-1.5 text-[12.5px] hover:bg-muted"
          >
            Cancel
          </Link>
        }
      />

      <form onSubmit={submit} className="space-y-4">
        {!existingRule ? (
          <Panel title="Stable rule definition" subtitle="No vertical-specific fields exist here.">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Rule code
                </span>
                <input value={form.ruleCode} onChange={set("ruleCode")} className={inputClass} />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Rule name
                </span>
                <input value={form.ruleName} onChange={set("ruleName")} className={inputClass} />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Rule family
                </span>
                <input value={form.ruleFamily} onChange={set("ruleFamily")} className={inputClass} />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Governing context type
                </span>
                <input
                  value={form.governingContextType}
                  onChange={set("governingContextType")}
                  className={inputClass}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Owner / authority reference
                </span>
                <input
                  value={form.ownerReference}
                  onChange={set("ownerReference")}
                  className={inputClass}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Description
                </span>
                <textarea
                  value={form.description}
                  onChange={set("description")}
                  rows={2}
                  className={areaClass}
                />
              </label>
            </div>
          </Panel>
        ) : (
          <Notice tone="stone">
            This will create a new version of <strong>{existingRule.rule_code}</strong> that supersedes
            the latest version. The prior version is preserved unchanged.
          </Notice>
        )}

        <Panel title="Version content">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Version label
              </span>
              <input value={form.versionLabel} onChange={set("versionLabel")} className={inputClass} />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Effective from (optional until activated)
              </span>
              <input
                type="date"
                value={form.effectiveFrom}
                onChange={set("effectiveFrom")}
                className={inputClass}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Rule statement
              </span>
              <textarea
                value={form.ruleStatement}
                onChange={set("ruleStatement")}
                rows={2}
                className={areaClass}
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Required inputs (comma separated)
              </span>
              <input
                value={form.requiredInputs}
                onChange={set("requiredInputs")}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Required evidence types (comma separated)
              </span>
              <input
                value={form.requiredEvidence}
                onChange={set("requiredEvidence")}
                className={inputClass}
              />
            </label>
            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.humanAuthority}
                onChange={(e) =>
                  setForm((current) => ({ ...current, humanAuthority: e.target.checked }))
                }
                className="h-3.5 w-3.5 rounded border-border"
              />
              <span className="text-[12.5px]">
                Human authority required — a machine/system actor may not record an authorised
                decision under this version.
              </span>
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Change reason (required)
              </span>
              <textarea
                value={form.changeReason}
                onChange={set("changeReason")}
                rows={2}
                className={areaClass}
              />
            </label>
          </div>
        </Panel>

        <Panel
          title="Structured definitions"
          subtitle="Generic primitives only: required_input_present · cross_input_consistency · evidence_type_satisfied. No vertical-specific concepts belong here."
        >
          <div className="grid gap-3 lg:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Applicability definition (JSON)
              </span>
              <textarea
                value={form.applicability}
                onChange={set("applicability")}
                rows={9}
                className={`${areaClass} font-mono text-[11.5px]`}
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Evaluation definition (JSON)
              </span>
              <textarea
                value={form.evaluation}
                onChange={set("evaluation")}
                rows={9}
                className={`${areaClass} font-mono text-[11.5px]`}
              />
            </label>
          </div>
        </Panel>

        {error ? <Notice tone="rose">{error}</Notice> : null}

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-primary px-3 py-1.5 text-[12.5px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? "Creating draft…" : "Create draft (not activated)"}
          </button>
          <span className="text-[11.5px] text-muted-foreground">
            Recorded as {meta.label}. Synthetic demonstration role.
          </span>
        </div>
      </form>
    </div>
  );
}