import Badge from "@/components/workbench/Badge";
import { EmptyState, Table, Td, Th } from "@/components/workbench/parts";
import { FINDING_META, metaFor } from "@/lib/workbench";

export default function FindingsList({ findings }) {
  if (!findings || !findings.length) {
    return <EmptyState>No findings were recorded for this evaluation.</EmptyState>;
  }
  return (
    <Table>
      <thead>
        <tr>
          <Th>Type</Th>
          <Th>Summary</Th>
          <Th>Input references</Th>
          <Th>Uncertainty</Th>
        </tr>
      </thead>
      <tbody>
        {findings.map((finding) => (
          <tr key={finding.id || finding.finding_id}>
            <Td>
              <Badge tone={metaFor(FINDING_META, finding.finding_type).tone}>
                {finding.finding_type}
              </Badge>
              {finding.severity_or_priority ? (
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {finding.severity_or_priority}
                </div>
              ) : null}
            </Td>
            <Td className="max-w-[30rem] text-[12.5px] leading-relaxed">{finding.summary}</Td>
            <Td>
              <div className="space-y-1 font-mono text-[10.5px]">
                {(finding.supporting_input_references || []).map((ref) => (
                  <div key={`s-${ref}`} className="text-emerald-800">
                    + {ref}
                  </div>
                ))}
                {(finding.contradicting_input_references || []).map((ref) => (
                  <div key={`c-${ref}`} className="text-amber-900">
                    − {ref}
                  </div>
                ))}
                {!(finding.supporting_input_references || []).length &&
                !(finding.contradicting_input_references || []).length ? (
                  <span className="text-muted-foreground">—</span>
                ) : null}
              </div>
            </Td>
            <Td className="max-w-[20rem] text-[11.5px] leading-relaxed text-muted-foreground">
              {finding.uncertainty || "—"}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}