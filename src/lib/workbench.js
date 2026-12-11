export const EXPERIMENT = {
  code: "SF-SPINE-002 Candidate v0.1",
  experiment: "Candidate Vertebra 2 – Experiment 01",
  banners: [
    "CANDIDATE VERTEBRA 2 – DISPOSABLE REFERENCE EXPERIMENT",
    "NOT A CANONICAL SYNERGYFLOW SPINE SPECIFICATION",
    "SYNTHETIC DATA ONLY",
    "NOT PRODUCTION READY",
  ],
};

export const SIMULATED_LABEL =
  "SIMULATED EVALUATION OUTPUT – NOT AN EXTERNAL RULE ENGINE OR AI DETERMINATION";

export const LIFECYCLE = [
  "Versioned Rule",
  "Applicability",
  "Frozen Inputs",
  "Evaluation",
  "Finding",
  "Authority",
  "Governed State",
];

export const SEPARATION = [
  {
    term: "Rule",
    text: "A versioned statement of what should be evaluated. It carries no outcome and no authority.",
  },
  {
    term: "Evaluation",
    text: "Determines what the frozen evidence and state indicate under one exact rule version and context.",
  },
  {
    term: "Decision",
    text: "Determines what may happen as a consequence, and only where authority is exercised.",
  },
];

export const ROLES = {
  rule_author: {
    key: "rule_author",
    label: "Rule Author",
    actor: "human",
    blurb: "May draft rules and rule versions. Creating a rule never activates it.",
  },
  evaluator: {
    key: "evaluator",
    label: "Evaluator / System Process",
    actor: "system",
    blurb:
      "May determine applicability and produce simulated evaluations and findings. Cannot create an authorised decision where the rule requires human authority.",
  },
  reviewer: {
    key: "reviewer",
    label: "Reviewer / Authorised Decision Maker",
    actor: "human",
    blurb:
      "May review evaluations, resolve exceptions and make authorised decisions. Consequential decisions require a reason.",
  },
  administrator: {
    key: "administrator",
    label: "Administrator",
    actor: "human",
    blurb: "Inspects rule lineage, audit provenance and processing exceptions.",
  },
};

export const TONES = {
  slate: "bg-slate-50 text-slate-700 border-slate-200",
  stone: "bg-stone-100 text-stone-700 border-stone-200",
  emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rose: "bg-rose-50 text-rose-800 border-rose-200",
  amber: "bg-amber-50 text-amber-900 border-amber-300",
  sky: "bg-sky-50 text-sky-800 border-sky-200",
  violet: "bg-violet-50 text-violet-800 border-violet-200",
  indigo: "bg-indigo-50 text-indigo-800 border-indigo-200",
};

export const OUTCOME_META = {
  satisfied: { label: "satisfied", tone: "emerald" },
  not_satisfied: { label: "not_satisfied", tone: "rose" },
  partially_satisfied: { label: "partially_satisfied", tone: "amber" },
  insufficient_evidence: { label: "insufficient_evidence", tone: "sky" },
  indeterminate: { label: "indeterminate", tone: "violet" },
  conflicting_evidence: { label: "conflicting_evidence", tone: "amber" },
  not_applicable: { label: "not_applicable", tone: "slate" },
};

export const APPLICABILITY_META = {
  applicable: { label: "applicable", tone: "emerald" },
  not_applicable: { label: "not_applicable", tone: "slate" },
  uncertain: { label: "uncertain", tone: "violet" },
  insufficient_information: { label: "insufficient_information", tone: "sky" },
};

export const COMPLETENESS_META = {
  complete: { label: "complete", tone: "emerald" },
  incomplete: { label: "incomplete", tone: "sky" },
  conflicting: { label: "conflicting", tone: "amber" },
  unavailable: { label: "unavailable", tone: "slate" },
};

export const PROCESSING_META = {
  pending: { label: "pending", tone: "slate" },
  evaluating: { label: "evaluating", tone: "indigo" },
  completed: { label: "completed", tone: "emerald" },
  failed: { label: "failed", tone: "rose" },
  retry_pending: { label: "retry_pending", tone: "amber" },
  manual_review_required: { label: "manual_review_required", tone: "violet" },
};

export const DECISION_META = {
  accept_evaluation: { label: "accept_evaluation", tone: "emerald" },
  reject_evaluation: { label: "reject_evaluation", tone: "rose" },
  request_more_information: { label: "request_more_information", tone: "sky" },
  approve_exception: { label: "approve_exception", tone: "indigo" },
  reject_exception: { label: "reject_exception", tone: "rose" },
  authorise_downstream_state: { label: "authorise_downstream_state", tone: "emerald" },
  hold: { label: "hold", tone: "amber" },
  superseded: { label: "superseded", tone: "slate" },
};

export const EXCEPTION_META = {
  open: { label: "open", tone: "amber" },
  under_review: { label: "under_review", tone: "indigo" },
  approved: { label: "approved", tone: "emerald" },
  rejected: { label: "rejected", tone: "rose" },
  resolved: { label: "resolved", tone: "emerald" },
  withdrawn: { label: "withdrawn", tone: "slate" },
};

export const VERSION_STATUS_META = {
  draft: { label: "draft", tone: "stone" },
  active: { label: "active", tone: "emerald" },
  superseded: { label: "superseded", tone: "slate" },
  withdrawn: { label: "withdrawn", tone: "rose" },
};

export const RULE_STATUS_META = {
  draft: { label: "draft", tone: "stone" },
  active: { label: "active", tone: "emerald" },
  inactive: { label: "inactive", tone: "slate" },
  retired: { label: "retired", tone: "rose" },
};

export const FINDING_META = {
  support: { label: "support", tone: "emerald" },
  contradiction: { label: "contradiction", tone: "amber" },
  missing_input: { label: "missing_input", tone: "sky" },
  exception: { label: "exception", tone: "indigo" },
  anomaly: { label: "anomaly", tone: "violet" },
  warning: { label: "warning", tone: "amber" },
  information: { label: "information", tone: "slate" },
};

export const ACTOR_META = {
  human: { label: "human", tone: "indigo" },
  system: { label: "system", tone: "slate" },
  process: { label: "process", tone: "stone" },
};

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const base = d.toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${base} UTC`;
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function nowIso() {
  return new Date().toISOString();
}

export function metaFor(metaMap, value) {
  return metaMap[value] || { label: value || "—", tone: "slate" };
}