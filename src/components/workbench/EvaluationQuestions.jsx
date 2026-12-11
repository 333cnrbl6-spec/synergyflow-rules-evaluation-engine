import { Panel } from "@/components/workbench/parts";

export default function EvaluationQuestions({ answers }) {
  return (
    <Panel
      title="Reviewer questions"
      subtitle="Every one of these must be answerable from this page alone."
      dense
    >
      <ol className="divide-y divide-border">
        {answers.map((item, index) => (
          <li key={item.question} className="flex gap-3 px-4 py-2">
            <span className="w-4 shrink-0 pt-0.5 font-mono text-[10.5px] text-muted-foreground">
              {index + 1}
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-medium leading-snug text-foreground">
                {item.question}
              </div>
              <div className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                {item.answer}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}