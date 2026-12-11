import { base44 } from "@/api/base44Client";
import { nowIso, ROLES } from "@/lib/workbench";
import {
  PROCESSOR_METHOD,
  evaluateApplicability,
  evaluateRuleVersion,
} from "@/lib/evaluationEngine";

function newRef(prefix) {
  const time = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${time}${rand}`;
}

export async function logAudit({
  actorType = "process",
  actorReference,
  eventType,
  recordType,
  recordId,
  ruleId,
  ruleVersionId,
  contextId,
  summary,
  provenanceNotes,
}) {
  return base44.entities.RuleAuditEvent.create({
    audit_event_id: newRef("AE"),
    timestamp: nowIso(),
    actor_type: actorType,
    actor_reference: actorReference || "unspecified",
    event_type: eventType,
    record_type: recordType || "",
    record_id: recordId || "",
    rule_id: ruleId || "",
    rule_version_id: ruleVersionId || "",
    context_id: contextId || "",
    summary,
    provenance_notes: provenanceNotes || "",
  });
}

export async function freezeInputSet({
  contextId,
  ruleVersionId,
  snapshot,
  evidence,
  capturedBy = "evaluator.process",
  completeness = "complete",
  provenanceNotes,
}) {
  const record = await base44.entities.RuleInputSet.create({
    input_set_id: newRef("IS"),
    context_id: contextId,
    rule_version_id: ruleVersionId,
    evidence_references: evidence || [],
    state_references: Object.keys(snapshot || {}).map((key) => `frozen.${key}`),
    input_snapshot: snapshot || {},
    captured_at: nowIso(),
    captured_by_or_process: capturedBy,
    provenance_notes:
      provenanceNotes ||
      "Frozen snapshot supplied to the evaluation. An evaluation never mutates its own input set.",
    completeness_status: completeness,
  });
  await logAudit({
    actorType: "process",
    actorReference: capturedBy,
    eventType: "input_set_frozen",
    recordType: "RuleInputSet",
    recordId: record.input_set_id,
    ruleVersionId,
    contextId,
    summary: `Input set ${record.input_set_id} frozen for context ${contextId} under rule version ${ruleVersionId}.`,
    provenanceNotes: provenanceNotes || "",
  });
  return record;
}

export async function runEvaluation({
  context,
  ruleVersion,
  ruleId,
  snapshot,
  evidence,
  capturedBy = "evaluator.process",
  completeness = "complete",
  provenanceNotes,
}) {
  const inputSet = await freezeInputSet({
    contextId: context.context_id,
    ruleVersionId: ruleVersion.rule_version_id,
    snapshot,
    evidence,
    capturedBy,
    completeness,
    provenanceNotes,
  });

  const applicabilityResult = evaluateApplicability({ ruleVersion, context });
  const applicability = await base44.entities.RuleApplicability.create({
    applicability_id: newRef("AP"),
    rule_version_id: ruleVersion.rule_version_id,
    context_id: context.context_id,
    input_set_id: inputSet.input_set_id,
    applicability_outcome: applicabilityResult.outcome,
    explanation: applicabilityResult.explanation,
    evaluated_by_or_process: capturedBy,
    evaluated_at: nowIso(),
    provenance_notes:
      "Applicability is evaluated separately from, and before, rule evaluation.",
  });
  await logAudit({
    actorType: "process",
    actorReference: capturedBy,
    eventType: "applicability_evaluated",
    recordType: "RuleApplicability",
    recordId: applicability.applicability_id,
    ruleId: ruleId || ruleVersion.rule_id,
    ruleVersionId: ruleVersion.rule_version_id,
    contextId: context.context_id,
    summary: `Applicability recorded as "${applicabilityResult.outcome}" for context ${context.context_id} under rule version ${ruleVersion.rule_version_id}.`,
    provenanceNotes: applicabilityResult.explanation,
  });

  if (applicabilityResult.outcome !== "applicable") {
    return { inputSet, applicability, evaluation: null, findings: [] };
  }

  const created = await base44.entities.RuleEvaluation.create({
    evaluation_id: newRef("EV"),
    rule_version_id: ruleVersion.rule_version_id,
    context_id: context.context_id,
    input_set_id: inputSet.input_set_id,
    applicability_id: applicability.applicability_id,
    explanation: "",
    evaluation_method: PROCESSOR_METHOD,
    evaluated_by_or_process: capturedBy,
    evaluated_at: nowIso(),
    uncertainty_or_limitations: "",
    machine_generated: true,
    processing_status: "evaluating",
    superseded_by_evaluation_id: "",
  });
  await logAudit({
    actorType: "process",
    actorReference: capturedBy,
    eventType: "evaluation_started",
    recordType: "RuleEvaluation",
    recordId: created.evaluation_id,
    ruleId: ruleId || ruleVersion.rule_id,
    ruleVersionId: ruleVersion.rule_version_id,
    contextId: context.context_id,
    summary: `Evaluation ${created.evaluation_id} started under rule version ${ruleVersion.rule_version_id} using frozen input set ${inputSet.input_set_id}.`,
  });

  const result = evaluateRuleVersion({ ruleVersion, inputSet });

  await base44.entities.RuleEvaluation.update(created.id, {
    outcome: result.outcome,
    explanation: result.explanation,
    uncertainty_or_limitations: result.uncertainty,
    processing_status: "completed",
    evaluated_at: nowIso(),
  });

  const findings = [];
  for (const finding of result.findings) {
    const saved = await base44.entities.EvaluationFinding.create({
      finding_id: newRef("FN"),
      evaluation_id: created.evaluation_id,
      finding_type: finding.finding_type,
      summary: finding.summary,
      supporting_input_references: finding.supporting_input_references || [],
      contradicting_input_references: finding.contradicting_input_references || [],
      uncertainty: finding.uncertainty || "",
      machine_generated: true,
      created_at: nowIso(),
      created_by_or_process: capturedBy,
    });
    findings.push(saved);
    await logAudit({
      actorType: "process",
      actorReference: capturedBy,
      eventType: "finding_created",
      recordType: "EvaluationFinding",
      recordId: saved.finding_id,
      ruleId: ruleId || ruleVersion.rule_id,
      ruleVersionId: ruleVersion.rule_version_id,
      contextId: context.context_id,
      summary: `${finding.finding_type} finding recorded on ${created.evaluation_id}.`,
    });
  }

  await logAudit({
    actorType: "process",
    actorReference: capturedBy,
    eventType: "evaluation_completed",
    recordType: "RuleEvaluation",
    recordId: created.evaluation_id,
    ruleId: ruleId || ruleVersion.rule_id,
    ruleVersionId: ruleVersion.rule_version_id,
    contextId: context.context_id,
    summary: `Evaluation ${created.evaluation_id} completed with outcome "${result.outcome}". No downstream state was authorised by this evaluation.`,
    provenanceNotes: "Simulated evaluation output. Not authority.",
  });

  return {
    inputSet,
    applicability,
    evaluation: { ...created, outcome: result.outcome, processing_status: "completed" },
    findings,
  };
}

export async function retryEvaluation({ evaluation, ruleVersion, inputSet, actorReference }) {
  await base44.entities.RuleEvaluation.update(evaluation.id, {
    processing_status: "retry_pending",
  });
  await logAudit({
    actorType: "process",
    actorReference,
    eventType: "evaluation_retry_pending",
    recordType: "RuleEvaluation",
    recordId: evaluation.evaluation_id,
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Retry requested for evaluation ${evaluation.evaluation_id}. The same evaluation record and its frozen input set ${evaluation.input_set_id} are reused; no new evaluation is created.`,
  });

  await base44.entities.RuleEvaluation.update(evaluation.id, { processing_status: "evaluating" });
  await logAudit({
    actorType: "process",
    actorReference,
    eventType: "evaluation_started",
    recordType: "RuleEvaluation",
    recordId: evaluation.evaluation_id,
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Retry attempt running on evaluation ${evaluation.evaluation_id} against frozen input set ${evaluation.input_set_id}.`,
  });

  const result = evaluateRuleVersion({ ruleVersion, inputSet });

  const priorNote = evaluation.uncertainty_or_limitations
    ? `${evaluation.uncertainty_or_limitations} `
    : "";

  await base44.entities.RuleEvaluation.update(evaluation.id, {
    outcome: result.outcome,
    explanation: result.explanation,
    uncertainty_or_limitations: `${priorNote}Recovered after a failed processing attempt. ${result.uncertainty}`.trim(),
    processing_status: "completed",
    evaluated_at: nowIso(),
  });

  const existing = await base44.entities.EvaluationFinding.filter({
    evaluation_id: evaluation.evaluation_id,
  });
  const stale = Array.isArray(existing) ? existing : existing?.items || [];
  for (const finding of stale) {
    await base44.entities.EvaluationFinding.delete(finding.id);
  }

  for (const finding of result.findings) {
    const saved = await base44.entities.EvaluationFinding.create({
      finding_id: newRef("FN"),
      evaluation_id: evaluation.evaluation_id,
      finding_type: finding.finding_type,
      summary: finding.summary,
      supporting_input_references: finding.supporting_input_references || [],
      contradicting_input_references: finding.contradicting_input_references || [],
      uncertainty: finding.uncertainty || "",
      machine_generated: true,
      created_at: nowIso(),
      created_by_or_process: actorReference,
    });
    await logAudit({
      actorType: "process",
      actorReference,
      eventType: "finding_created",
      recordType: "EvaluationFinding",
      recordId: saved.finding_id,
      ruleVersionId: evaluation.rule_version_id,
      contextId: evaluation.context_id,
      summary: `${finding.finding_type} finding recorded on ${evaluation.evaluation_id} during retry.`,
    });
  }

  await logAudit({
    actorType: "process",
    actorReference,
    eventType: "evaluation_completed",
    recordType: "RuleEvaluation",
    recordId: evaluation.evaluation_id,
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Retry completed on evaluation ${evaluation.evaluation_id} with outcome "${result.outcome}". The prior failed attempt remains visible in this audit trail.`,
  });

  return { ...evaluation, outcome: result.outcome, processing_status: "completed" };
}

export async function escalateToManualReview({ evaluation, actorReference, reason }) {
  await base44.entities.RuleEvaluation.update(evaluation.id, {
    processing_status: "manual_review_required",
  });
  await logAudit({
    actorType: "human",
    actorReference,
    eventType: "evaluation_escalated",
    recordType: "RuleEvaluation",
    recordId: evaluation.evaluation_id,
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Evaluation ${evaluation.evaluation_id} escalated to manual review. Automated processing is not retried further.`,
    provenanceNotes: reason || "",
  });
}

export async function recordDecision({
  evaluation,
  ruleVersion,
  decision,
  reason,
  authorityBasis,
  role,
  actorReference,
}) {
  if (!reason || !reason.trim()) {
    throw new Error("A consequential decision requires an explicit reason.");
  }
  const actorType = (ROLES[role] && ROLES[role].actor) || "human";
  if (ruleVersion && ruleVersion.human_authority_required && actorType !== "human") {
    throw new Error(
      "This rule version requires human authority. A system or process actor cannot create an authorised decision.",
    );
  }

  const record = await base44.entities.EvaluationDecision.create({
    decision_id: newRef("DEC"),
    evaluation_id: evaluation.evaluation_id,
    context_id: evaluation.context_id,
    rule_version_id: evaluation.rule_version_id,
    decision,
    decision_reason: reason.trim(),
    decision_maker: actorReference,
    authority_or_role: (ROLES[role] && ROLES[role].label) || "unspecified",
    decision_timestamp: nowIso(),
    authority_basis:
      authorityBasis && authorityBasis.trim()
        ? authorityBasis.trim()
        : "Synthetic demonstration role. Not a production identity or security assurance.",
    superseded_by_decision_id: "",
  });

  await logAudit({
    actorType,
    actorReference,
    eventType: "decision_made",
    recordType: "EvaluationDecision",
    recordId: record.decision_id,
    ruleId: ruleVersion ? ruleVersion.rule_id : "",
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Decision "${decision}" recorded on ${evaluation.evaluation_id} under rule version ${evaluation.rule_version_id}.`,
    provenanceNotes: record.decision_reason,
  });

  if (decision === "authorise_downstream_state") {
    await logAudit({
      actorType,
      actorReference,
      eventType: "downstream_state_authorised",
      recordType: "EvaluationDecision",
      recordId: record.decision_id,
      ruleId: ruleVersion ? ruleVersion.rule_id : "",
      ruleVersionId: evaluation.rule_version_id,
      contextId: evaluation.context_id,
      summary: `Governed downstream state authorised for context ${evaluation.context_id} — traceable to rule version ${evaluation.rule_version_id}, input set ${evaluation.input_set_id}, evaluation ${evaluation.evaluation_id} and decision ${record.decision_id}.`,
    });
  }

  return record;
}

export async function raiseException({
  evaluation,
  exceptionType,
  description,
  actorReference,
  actorType = "human",
  role,
}) {
  const record = await base44.entities.EvaluationException.create({
    exception_id: newRef("EX"),
    evaluation_id: evaluation.evaluation_id,
    rule_version_id: evaluation.rule_version_id,
    context_id: evaluation.context_id,
    exception_type: exceptionType,
    description,
    requested_by: actorReference,
    requested_at: nowIso(),
    status: "open",
    resolution_reason: "",
    resolved_by: "",
    resolved_at: "",
  });
  await logAudit({
    actorType,
    actorReference,
    eventType: "exception_raised",
    recordType: "EvaluationException",
    recordId: record.exception_id,
    ruleVersionId: evaluation.rule_version_id,
    contextId: evaluation.context_id,
    summary: `Exception raised on ${evaluation.evaluation_id} (${exceptionType}). It affects this evaluation and context only; the shared rule version is unchanged.`,
    provenanceNotes: description,
  });
  return record;
}

export async function resolveException({
  exception,
  status,
  reason,
  actorReference,
  actorType = "human",
  role,
}) {
  if (!reason || !reason.trim()) {
    throw new Error("Resolving an exception requires an explicit reason.");
  }
  await base44.entities.EvaluationException.update(exception.id, {
    status,
    resolution_reason: reason.trim(),
    resolved_by: actorReference,
    resolved_at: nowIso(),
  });
  await logAudit({
    actorType,
    actorReference,
    eventType: "exception_reviewed",
    recordType: "EvaluationException",
    recordId: exception.exception_id,
    ruleVersionId: exception.rule_version_id,
    contextId: exception.context_id,
    summary: `Exception ${exception.exception_id} recorded as "${status}". The governing rule version ${exception.rule_version_id} was not modified; changing the rule for everybody requires a new rule version.`,
    provenanceNotes: reason.trim(),
  });
}

export async function createRuleDefinition({
  ruleCode,
  ruleName,
  ruleFamily,
  description,
  governingContextType,
  ownerReference,
  actorReference,
}) {
  const ruleId = newRef("RD");
  const definition = await base44.entities.RuleDefinition.create({
    rule_id: ruleId,
    rule_code: ruleCode,
    rule_name: ruleName,
    rule_family: ruleFamily,
    description,
    governing_context_type: governingContextType,
    owner_or_authority_reference: ownerReference,
    current_version_id: "",
    status: "draft",
    created_at: nowIso(),
  });
  await logAudit({
    actorType: "human",
    actorReference,
    eventType: "rule_created",
    recordType: "RuleDefinition",
    recordId: ruleId,
    ruleId,
    summary: `Draft rule definition ${ruleCode} created. Creating a rule does not activate it.`,
  });
  return definition;
}

export async function createRuleVersion({
  rule,
  versionLabel,
  versionNumber,
  ruleStatement,
  applicabilityDefinition,
  evaluationDefinition,
  requiredInputs,
  requiredEvidenceTypes,
  humanAuthorityRequired,
  effectiveFrom,
  changeReason,
  supersedesRuleVersionId,
  actorReference,
  activate = false,
}) {
  const versionId = newRef("RV");
  const version = await base44.entities.RuleVersion.create({
    rule_version_id: versionId,
    rule_id: rule.rule_id,
    version_number: versionNumber,
    version_label: versionLabel,
    effective_from: effectiveFrom || "",
    effective_until: "",
    rule_statement: ruleStatement,
    applicability_definition: applicabilityDefinition,
    evaluation_definition: evaluationDefinition,
    required_inputs: requiredInputs || [],
    required_evidence_types: requiredEvidenceTypes || [],
    human_authority_required: Boolean(humanAuthorityRequired),
    created_by: actorReference,
    created_at: nowIso(),
    change_reason: changeReason,
    supersedes_rule_version_id: supersedesRuleVersionId || "",
    status: activate ? "active" : "draft",
  });
  await logAudit({
    actorType: "human",
    actorReference,
    eventType: "rule_version_created",
    recordType: "RuleVersion",
    recordId: versionId,
    ruleId: rule.rule_id,
    ruleVersionId: versionId,
    summary: `Rule version ${versionLabel} created for ${rule.rule_code}${
      supersedesRuleVersionId ? `, superseding ${supersedesRuleVersionId}` : ""
    }.`,
    provenanceNotes: changeReason,
  });
  return version;
}

export async function activateRuleVersion({ rule, version, actorReference }) {
  const existing = await base44.entities.RuleVersion.filter({ rule_id: rule.rule_id });
  const activeOnes = (existing.items || []).filter(
    (v) => v.status === "active" && v.rule_version_id !== version.rule_version_id,
  );
  for (const old of activeOnes) {
    await base44.entities.RuleVersion.update(old.id, {
      status: "superseded",
      effective_until: nowIso().slice(0, 10),
    });
    await logAudit({
      actorType: "human",
      actorReference,
      eventType: "rule_superseded",
      recordType: "RuleVersion",
      recordId: old.rule_version_id,
      ruleId: rule.rule_id,
      ruleVersionId: old.rule_version_id,
      summary: `Rule version ${old.version_label} superseded by ${version.version_label}. Its historical meaning is preserved unchanged.`,
    });
  }

  await base44.entities.RuleVersion.update(version.id, {
    status: "active",
    effective_from: version.effective_from || nowIso().slice(0, 10),
  });
  await base44.entities.RuleDefinition.update(rule.id, {
    status: "active",
    current_version_id: version.rule_version_id,
  });
  await logAudit({
    actorType: "human",
    actorReference,
    eventType: "rule_activated",
    recordType: "RuleVersion",
    recordId: version.rule_version_id,
    ruleId: rule.rule_id,
    ruleVersionId: version.rule_version_id,
    summary: `Rule version ${version.version_label} activated for ${rule.rule_code}. Activation is a separate, explicit step from creation.`,
  });
}

export async function reEvaluate({
  evaluation,
  context,
  ruleVersion,
  ruleId,
  snapshot,
  evidence,
  capturedBy,
  provenanceNotes,
}) {
  const result = await runEvaluation({
    context,
    ruleVersion,
    ruleId,
    snapshot,
    evidence,
    capturedBy,
    provenanceNotes:
      provenanceNotes ||
      "New governed input set created to correct the state previously supplied.",
  });
  if (result.evaluation) {
    await base44.entities.RuleEvaluation.update(evaluation.id, {
      superseded_by_evaluation_id: result.evaluation.evaluation_id,
    });
    await logAudit({
      actorType: "process",
      actorReference: capturedBy,
      eventType: "evaluation_superseded",
      recordType: "RuleEvaluation",
      recordId: evaluation.evaluation_id,
      ruleVersionId: evaluation.rule_version_id,
      contextId: evaluation.context_id,
      summary: `Evaluation ${evaluation.evaluation_id} superseded by ${result.evaluation.evaluation_id}. The original evaluation and its frozen input set remain unchanged and continue to cite ${evaluation.rule_version_id}.`,
    });
  }
  return result;
}