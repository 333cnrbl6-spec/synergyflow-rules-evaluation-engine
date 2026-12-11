export function indexBy(list, key) {
  const map = {};
  (list || []).forEach((item) => {
    if (item && item[key]) map[item[key]] = item;
  });
  return map;
}

export function groupBy(list, key) {
  const map = {};
  (list || []).forEach((item) => {
    const k = item && item[key];
    if (!k) return;
    if (!map[k]) map[k] = [];
    map[k].push(item);
  });
  return map;
}

export function buildIndexes(data) {
  return {
    ruleById: indexBy(data.RuleDefinition, "rule_id"),
    versionById: indexBy(data.RuleVersion, "rule_version_id"),
    contextById: indexBy(data.RuleContext, "context_id"),
    inputSetById: indexBy(data.RuleInputSet, "input_set_id"),
    applicabilityById: indexBy(data.RuleApplicability, "applicability_id"),
    evaluationById: indexBy(data.RuleEvaluation, "evaluation_id"),
    decisionsByEval: groupBy(data.EvaluationDecision, "evaluation_id"),
    exceptionsByEval: groupBy(data.EvaluationException, "evaluation_id"),
    findingsByEval: groupBy(data.EvaluationFinding, "evaluation_id"),
  };
}

export function decisionsFor(data, evaluationId) {
  return (data.EvaluationDecision || []).filter((d) => d.evaluation_id === evaluationId);
}

export function hasRecordedDecision(data, evaluationId) {
  return decisionsFor(data, evaluationId).some((d) => d.decision !== "superseded");
}

export function isAwaitingReview(data, evaluation) {
  return (
    evaluation.processing_status === "completed" &&
    !hasRecordedDecision(data, evaluation.evaluation_id)
  );
}

export function versionsOfRule(data, ruleId) {
  return (data.RuleVersion || [])
    .filter((v) => v.rule_id === ruleId)
    .sort((a, b) => (a.version_number || 0) - (b.version_number || 0));
}

export function currentVersionOf(data, rule) {
  if (!rule) return null;
  const versions = versionsOfRule(data, rule.rule_id);
  return (
    versions.find((v) => v.rule_version_id === rule.current_version_id) ||
    versions.find((v) => v.status === "active") ||
    versions[versions.length - 1] ||
    null
  );
}

export function auditForEvaluation(data, evaluation, extraIds) {
  const ids = new Set([
    evaluation.evaluation_id,
    evaluation.input_set_id,
    evaluation.applicability_id,
    ...(extraIds || []),
  ]);
  return (data.RuleAuditEvent || [])
    .filter((event) => ids.has(event.record_id))
    .sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1));
}

export function sortByTimestampDesc(list) {
  return [...(list || [])].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
}