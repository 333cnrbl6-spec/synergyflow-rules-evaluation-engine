import { createFileRoute, Link } from "@tanstack/react-router";
import Badge from "@/components/workbench/Badge";
import {
  EmptyState,
  Mono,
  Notice,
  PageHeader,
  Panel,
  Table,
  Td,
  Th,
} from "@/components/workbench/parts";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { currentVersionOf, versionsOfRule } from "@/lib/workbenchSelectors";
import { RULE_STATUS_META, formatDate, metaFor } from "@/lib/workbench";

export const Route = createFileRoute("/rules/")({
  component: RuleLibraryPage,
  head: () => ({
    meta: [
      { title: "Rule Library · SynergyFlow Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Versioned synthetic rules, their families, active versions and authority requirements.",
      },
    ],
  }),
});

function RuleLibraryPage() {
  const { data, loading, error } = useWorkbenchData();

  return (
    <div className="space-y-6">
      <PageHeader
        reference="Rule ≠ Evaluation ≠ Decision"
        title="Rule Library"
        description="Stable rule identities with their version lineage. A rule describes what should be evaluated; it carries no outcome and no authority of its own."
        actions={
          <Link
            to="/rules/new"
            className="rounded bg-primary px-2.5 py-1.5 text-[12.5px] font-medium text-primary-foreground"
          >
            Draft a new rule
          </Link>
        }
      />

      {error ? <Notice tone="rose">The rule library could not be loaded.</Notice> : null}

      {loading ? (
        <div className="py-16 text-center text-[13px] text-muted-foreground">
          Loading synthetic rule records…
        </div>
      ) : (
        <Panel
          title={`${data.RuleDefinition.length} rule definitions`}
          subtitle="Vertical-specific concepts live in rule packs, never in the shared rule entity."
          dense
        >
          {data.RuleDefinition.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Name</Th>
                  <Th>Family</Th>
                  <Th>Version lineage</Th>
                  <Th>Active version</Th>
                  <Th>Effective</Th>
                  <Th>Status</Th>
                  <Th>Human authority</Th>
                </tr>
              </thead>
              <tbody>
                {data.RuleDefinition.map((rule) => {
                  const versions = versionsOfRule(data, rule.rule_id);
                  const current = currentVersionOf(data, rule);
                  return (
                    <tr key={rule.id} className="hover:bg-muted/40">
                      <Td>
                        <Link
                          to="/rules/$ruleId"
                          params={{ ruleId: rule.id }}
                          className="font-mono text-[12px] font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
                        >
                          {rule.rule_code}
                        </Link>
                      </Td>
                      <Td className="max-w-[18rem] text-[12.5px] leading-snug">{rule.rule_name}</Td>
                      <Td>
                        <Mono className="text-muted-foreground">{rule.rule_family}</Mono>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-1">
                          {versions.map((v, index) => (
                            <span key={v.rule_version_id} className="flex items-center gap-1">
                              {index > 0 ? (
                                <span className="text-[10px] text-muted-foreground">→</span>
                              ) : null}
                              <span
                                className={
                                  v.status === "active"
                                    ? "rounded border border-emerald-200 bg-emerald-50 px-1 font-mono text-[10px] text-emerald-800"
                                    : v.status === "draft"
                                      ? "rounded border border-dashed border-border px-1 font-mono text-[10px] text-muted-foreground"
                                      : "rounded border border-border bg-muted/60 px-1 font-mono text-[10px] text-muted-foreground"
                                }
                              >
                                {v.version_label}
                              </span>
                            </span>
                          ))}
                          {!versions.length ? (
                            <span className="font-mono text-[10.5px] text-muted-foreground">
                              no versions
                            </span>
                          ) : null}
                        </div>
                      </Td>
                      <Td>
                        <Mono>{current ? current.version_label : "—"}</Mono>
                      </Td>
                      <Td>
                        <div className="font-mono text-[10.5px] leading-relaxed text-muted-foreground">
                          <div>from {formatDate(current && current.effective_from)}</div>
                          <div>until {formatDate(current && current.effective_until)}</div>
                        </div>
                      </Td>
                      <Td>
                        <Badge tone={metaFor(RULE_STATUS_META, rule.status).tone}>{rule.status}</Badge>
                      </Td>
                      <Td>
                        <Mono className="text-[11px]">
                          {current ? (current.human_authority_required ? "required" : "not required") : "—"}
                        </Mono>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          ) : (
            <EmptyState>No rules recorded.</EmptyState>
          )}
        </Panel>
      )}
    </div>
  );
}