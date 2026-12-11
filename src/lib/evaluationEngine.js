// Deterministic simulated processor for the SF-SPINE-002 candidate.
// It interprets a RuleVersion's structured definitions using generic primitives only:
//   required_input_present · cross_input_consistency · evidence_type_satisfied
// It contains no vertical-specific concepts and no legal/regulatory rules.
// It is NOT an external rule engine and NOT an AI determination.

export const PROCESSOR_METHOD = "simulated_deterministic_processor_v0.1";

export const SIMULATED_NOTE =
  "SIMULATED EVALUATION OUTPUT – NOT AN EXTERNAL RULE ENGINE OR AI DETERMINATION";

function readPath(obj, path) {
  if (!obj || !path) return undefined;
  return String(path)
    .split(".")
    .reduce((acc, key) => (acc === null || acc === undefined ? undefined : acc[key]), obj);
}

function isPresent(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function show(value) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function evaluateApplicability({ ruleVersion, context }) {
  const def = (ruleVersion && ruleVersion.applicability_definition) || {};
  const contextType = context ? context.context_type : null;
  const declaredTypes = Array.isArray(def.context_types) ? def.context_types : [];

  if (declaredTypes.length && !declaredTypes.includes(contextType)) {
    return {
      outcome: "not_applicable",
      explanation: `Context type "${contextType}" is outside the context types this rule version declares (${declaredTypes.join(
        ", ",
      )}). The rule does not apply to this context.`,
    };
  }

  const requiredFields = Array.isArray(def.required_context_fields)
    ? def.required_context_fields
    : [];
  const missingFields = requiredFields.filter((f) => !isPresent(readPath(context, f)));
  if (missingFields.length) {
    return {
      outcome: "insufficient_information",
      explanation: `The context record is missing required field(s): ${missingFields.join(
        ", ",
      )}. Applicability cannot be established from what is recorded.`,
    };
  }

  const condition = def.condition;
  if (condition && condition.field) {
    const actual =
      readPath(context && context.current_operational_state, condition.field) ??
      readPath(context, condition.field);
    if (condition.operator === "in") {
      const values = Array.isArray(condition.values) ? condition.values : [];
      if (!values.includes(actual)) {
        return {
          outcome: "not_applicable",
          explanation: `Recorded state ${condition.field} = "${show(
            actual ?? "not recorded",
          )}" is not among the applicability states this rule version covers (${values.join(
            ", ",
          )}).`,
        };
      }
    }
    if (condition.operator === "equals" && String(actual) !== String(condition.value)) {
      return {
        outcome: "not_applicable",
        explanation: `Recorded state ${condition.field} = "${show(
          actual ?? "not recorded",
        )}" does not meet the declared applicability condition (${condition.value}).`,
      };
    }
  }

  return {
    outcome: "applicable",
    explanation: `Context type "${contextType}" is within the declared scope${
      declaredTypes.length ? ` (${declaredTypes.join(", ")})` : ""
    } and the recorded state meets the declared applicability condition.`,
  };
}

function uncertaintyFor(outcome) {
  switch (outcome) {
    case "satisfied":
      return "All declared checks were supported by the frozen input set. Satisfaction is bounded by exactly that input set and is not a statement about anything outside it.";
    case "not_satisfied":
      return "Evidence is present in the frozen input set and records the requirement as unmet. The processor reports the requirement as unmet; it does not determine any consequence.";
    case "partially_satisfied":
      return "Only part of the declared requirement could be supported by the frozen input set. Partial evaluation is not full compliance.";
    case "insufficient_evidence":
      return "Required input or evidence was absent from the frozen input set. Absence is not evidence of failure, and no outcome was forced.";
    case "conflicting_evidence":
      return "The supplied state values disagree with one another. The processor records the disagreement only; it does not decide which value is correct, nor assert any physical or operational fact beyond the supplied evidence.";
    case "indeterminate":
      return "The rule pack declares this state indeterminate for the processor. No outcome was forced and no authority was exercised.";
    default:
      return "No determination was produced.";
  }
}

export function evaluateRuleVersion({ ruleVersion, inputSet }) {
  const def = (ruleVersion && ruleVersion.evaluation_definition) || {};
  const checks = Array.isArray(def.checks) ? def.checks : [];
  const snapshot = (inputSet && inputSet.input_snapshot) || {};
  const evidence = Array.isArray(inputSet && inputSet.evidence_references)
    ? inputSet.evidence_references
    : [];

  const findings = [];
  const passed = [];
  const missing = [];
  const contradictions = [];
  const unmet = [];

  const indeterminateWhen = def.indeterminate_when;
  if (indeterminateWhen && indeterminateWhen.field) {
    const actual = readPath(snapshot, indeterminateWhen.field);
    const matches =
      indeterminateWhen.operator === "equals"
        ? String(actual) === String(indeterminateWhen.value)
        : isPresent(actual);
    if (matches) {
      findings.push({
        finding_type: "information",
        summary: `The rule pack declares "${indeterminateWhen.field} = ${show(
          actual,
        )}" an indeterminate condition. The processor therefore records no outcome rather than forcing one.`,
        supporting_input_references: [indeterminateWhen.field],
        contradicting_input_references: [],
        uncertainty: uncertaintyFor("indeterminate"),
      });
      return {
        outcome: "indeterminate",
        explanation: `A declared indeterminate condition was met by the frozen input set (${indeterminateWhen.field} = ${show(
          actual,
        )}). No outcome was forced.`,
        uncertainty: uncertaintyFor("indeterminate"),
        findings,
      };
    }
  }

  checks.forEach((check, index) => {
    const label = check.label || check.id || `check ${index + 1}`;

    if (check.type === "required_input_present") {
      const value = readPath(snapshot, check.key);
      if (!isPresent(value)) {
        missing.push(label);
        findings.push({
          finding_type: "missing_input",
          summary: `Required input "${check.key}" was not present in the frozen input set.`,
          supporting_input_references: [],
          contradicting_input_references: [check.key],
          uncertainty: "The input was absent at capture time; absence is not a finding of failure.",
        });
      } else {
        passed.push(label);
        findings.push({
          finding_type: "support",
          summary: `Required input "${check.key}" was present in the frozen input set: ${show(
            value,
          )}.`,
          supporting_input_references: [check.key],
          contradicting_input_references: [],
        });
      }
      return;
    }

    if (check.type === "cross_input_consistency") {
      const keys = Array.isArray(check.keys) ? check.keys : [];
      const pairs = keys.map((key) => [key, readPath(snapshot, key)]);
      const absent = pairs.filter(([, value]) => !isPresent(value)).map(([key]) => key);
      if (absent.length) {
        missing.push(label);
        findings.push({
          finding_type: "missing_input",
          summary: `Cross-input consistency for ${keys.join(
            ", ",
          )} could not be checked because ${absent.join(", ")} was absent from the frozen input set.`,
          supporting_input_references: [],
          contradicting_input_references: absent,
          uncertainty: "Consistency cannot be assessed on an incomplete set of inputs.",
        });
        return;
      }
      const distinct = new Set(
        pairs.map(([, value]) => String(value).trim().toLowerCase()),
      );
      if (distinct.size === 1) {
        passed.push(label);
        findings.push({
          finding_type: "support",
          summary: `All ${keys.length} referenced state values agree: ${pairs
            .map(([key, value]) => `${key} = ${show(value)}`)
            .join(", ")}.`,
          supporting_input_references: keys,
          contradicting_input_references: [],
        });
      } else {
        contradictions.push(label);
        findings.push({
          finding_type: "contradiction",
          summary: `The supplied state values disagree: ${pairs
            .map(([key, value]) => `${key} = ${show(value)}`)
            .join(
              ", ",
            )}. This records only that the evidence supplied is mutually inconsistent. It does not assert where anything physically is, or which value is correct.`,
          supporting_input_references: [],
          contradicting_input_references: keys,
          uncertainty:
            "The processor cannot determine which supplied value is correct, nor any operational consequence.",
        });
      }
      return;
    }

    if (check.type === "evidence_type_satisfied") {
      const entries = evidence.filter((e) => e.evidence_type === check.evidence_type);
      if (!entries.length) {
        missing.push(label);
        findings.push({
          finding_type: "missing_input",
          summary: `No evidence of type "${check.evidence_type}" is present in the frozen input set.`,
          supporting_input_references: [],
          contradicting_input_references: [check.evidence_type],
          uncertainty: "Absence of evidence is not evidence of failure.",
        });
        return;
      }
      const failedEntry = entries.find(
        (e) => e.status === "failed" || e.status === "rejected",
      );
      if (failedEntry) {
        unmet.push(label);
        findings.push({
          finding_type: "warning",
          summary: `Evidence of type "${check.evidence_type}" is present but recorded as "${
            failedEntry.status
          }" (${failedEntry.reference}${
            failedEntry.note ? `: ${failedEntry.note}` : ""
          }). The requirement is not met.`,
          supporting_input_references: [],
          contradicting_input_references: [failedEntry.reference],
          uncertainty: "The requirement is affirmatively unmet by the recorded evidence.",
        });
        return;
      }
      passed.push(label);
      findings.push({
        finding_type: "support",
        summary: `Evidence of type "${check.evidence_type}" is present: ${entries
          .map((e) => e.reference)
          .join(", ")}.`,
        supporting_input_references: entries.map((e) => e.reference),
        contradicting_input_references: [],
      });
      return;
    }

    findings.push({
      finding_type: "information",
      summary: `Declared check "${label}" uses a primitive this processor does not implement, so it was not evaluated.`,
      supporting_input_references: [],
      contradicting_input_references: [],
      uncertainty: "Unimplemented primitive. No outcome may be inferred from it.",
    });
  });

  let outcome;
  if (contradictions.length) outcome = "conflicting_evidence";
  else if (missing.length) outcome = "insufficient_evidence";
  else if (unmet.length) outcome = "not_satisfied";
  else if (!checks.length) outcome = "indeterminate";
  else if (passed.length && unmet.length) outcome = "partially_satisfied";
  else outcome = "satisfied";

  const parts = [`${checks.length} declared check(s) evaluated against the frozen input set.`];
  if (passed.length) parts.push(`${passed.length} supported.`);
  if (missing.length) parts.push(`${missing.length} could not be evaluated for want of input or evidence.`);
  if (contradictions.length) parts.push(`${contradictions.length} found the supplied state mutually inconsistent.`);
  if (unmet.length) parts.push(`${unmet.length} found the requirement affirmatively unmet.`);
  parts.push(
    `Recorded outcome: ${outcome}. This records what the frozen evidence and state indicate under this rule version; it is not an authorised decision and has no downstream effect on its own.`,
  );

  return {
    outcome,
    explanation: parts.join(" "),
    uncertainty: uncertaintyFor(outcome),
    findings,
  };
}