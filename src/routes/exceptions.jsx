import { createFileRoute, Link } from "@tanstack/react-router";
import Badge from "@/components/workbench/Badge";
import ExceptionRow from "@/components/workbench/ExceptionRow";
import {
  EmptyState,
  Notice,
  PageHeader,
  Panel,
  Table,
  Td,
  Th,
} from "@/components/workbench/parts";
import { useRole } from "@/components/workbench/RoleContext";
import { useWorkbenchData } from "@/lib/useWorkbenchData";
import { EXCEPTION_META, metaFor } from "@/lib/workbench";

export const Route = createFileRoute("/exceptions")({
  component: ExceptionsPage,
  head: () => ({
    meta: [
      { title: "Exceptions & Overrides · SynergyFlow Rules & Evaluation Workbench" },
      {
        name: "description",
        content: "Exceptions, override requests and unresolved evaluation conditions with their authority and resolution.",
      },
    ],
  }),
});

function ExceptionsPage() {
  const { role, meta } = useRole();
  const { data, loading, error, reload } = useWorkbenchData();

  if (loading) {
    return (
      <div className="py-16 text-center text-[13px] text-muted-foreground">
        Loading exception records…
      </div>
    );
  }
  if (error || !data) return <Notice tone="rose">Exceptions could not be loaded.</Notice>;

  const open = data.EvaluationException.filter((x) => ["open", "under_review"].includes(x.status));
  const closed = data.EvaluationException.filter(
    (x) => !["open", "under_review"].includes(x.status),
  );

  const rows = [...open, ...closed];

  return (
    <div className="space-y-6">
      <PageHeader
        reference="Exceptions affect one evaluation and one context"
        title="Exceptions & Overrides"
        description="An exception records actor, reason, time and the exact rule version and context it affects. Granting an exception never rewrites the governing rule version for everybody else — that requires a new version."
        actions={
          <>
            <Badge tone={metaFor(EXCEPTION_META, "open").tone}>{open.length} open / under review</Badge>
            <Badge tone="slate">{closed.length} closed</Badge>
          </>
        }
      />

      <Notice tone="stone">
        Acting as <strong>{meta.label}</strong>. Only the Reviewer / Authorised Decision Maker may
        resolve an exception, and a resolution reason is required.
      </Notice>

      <Panel
        title={`${rows.length} exceptions`}
        subtitle="The affected rule version and evaluation are shown on every row."
        dense
      >
        {rows.length ? (
          <Table>
            <thead>
              <tr>
                <Th>Status</Th>
                <Th>Affected rule version / context</Th>
                <Th>Reason</Th>
                <Th>Requested</Th>
                <Th>Authorised resolver / resolution</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((exception) => (
                <ExceptionRow
                  key={exception.id}
                  exception={exception}
                  evaluation={data.RuleEvaluation.find(
                    (e) => e.evaluation_id === exception.evaluation_id,
                  )}
                  onChanged={reload}
                />
              ))}
            </tbody>
          </Table>
        ) : (
          <EmptyState>No exceptions recorded.</EmptyState>
        )}
      </Panel>

      <div className="text-[12.5px]">
        <Link to="/evaluations" className="underline underline-offset-2">
          Raise an exception from an evaluation
        </Link>
      </div>
    </div>
  );
}