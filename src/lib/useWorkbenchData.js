import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const ENTITIES = {
  RuleDefinition: base44.entities.RuleDefinition,
  RuleVersion: base44.entities.RuleVersion,
  RuleContext: base44.entities.RuleContext,
  RuleInputSet: base44.entities.RuleInputSet,
  RuleApplicability: base44.entities.RuleApplicability,
  RuleEvaluation: base44.entities.RuleEvaluation,
  EvaluationFinding: base44.entities.EvaluationFinding,
  EvaluationException: base44.entities.EvaluationException,
  EvaluationDecision: base44.entities.EvaluationDecision,
  RuleAuditEvent: base44.entities.RuleAuditEvent,
};

export function useWorkbenchData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    const names = Object.keys(ENTITIES);
    const results = await Promise.all(
      names.map((name) => ENTITIES[name].list({ sort: "created_date", limit: 500 })),
    );
    const next = {};
    names.forEach((name, index) => {
      const result = results[index];
      next[name] = Array.isArray(result) ? result : result?.items || [];
    });
    setData(next);
    setError(null);
    return next;
  }, []);

  useEffect(() => {
    reload().catch((err) => setError(err));
  }, [reload]);

  return { data, loading: !data && !error, error, reload };
}

export function indexBy(list, key) {
  const map = {};
  (list || []).forEach((item) => {
    map[item[key]] = item;
  });
  return map;
}

export function groupBy(list, key) {
  const map = {};
  (list || []).forEach((item) => {
    const k = item[key];
    if (!map[k]) map[k] = [];
    map[k].push(item);
  });
  return map;
}