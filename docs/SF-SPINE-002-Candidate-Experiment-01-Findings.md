# Candidate Experiment Findings

**Record type:** experiment close-out (documentation only)
**Record created:** 2026-12-11
**Prototype preserved as-is:** yes — no functional change, no evaluator change, no corpus change
**Acceptance result preserved:** 26 / 26 PASS

---

## Status

**SF-SPINE-002 Candidate v0.1 — Rules & Evaluation Engine**

**Experiment 01: IMPLEMENTATION TEST PASSED**

This does NOT mean SF-SPINE-002 has been accepted as a canonical SynergyFlow vertebra.

The candidate must now be challenged against the wider SynergyFlow archaeological corpus.

---

## Preserve these successful experimental findings

This implementation demonstrated that:

- RuleDefinition is separate from RuleVersion;
- historical RuleVersions preserve historical meaning;
- applicability is separate from evaluation;
- a frozen RuleInputSet is held per evaluation;
- Rule ≠ Evaluation ≠ Authorised Decision;
- `not_applicable`, `insufficient_evidence`, `indeterminate` and `conflicting_evidence` are legitimate outcomes;
- evaluation is deterministic and invents no confidence, compliance percentages, probabilities or risk scores;
- evaluation failures remain visible and recoverable;
- retry produces no duplicate successful evaluation;
- exceptions are scoped to their specific context/evaluation rather than silently rewriting the shared rule;
- downstream authorised state is traceable to context, RuleVersion, InputSet, Evaluation and Decision;
- four unrelated synthetic contexts use the same candidate core without vertical-specific fields;
- the Glasgow / Glasgow / Birmingham parcel example detects a data/state conflict without claiming unsupported physical facts.

---

## Preserve the defects found and repaired

Recorded even though subsequently repaired. They are part of the experimental evidence and are not to be hidden.

1. Decision authority was initially too broad. It was tightened so that only the synthetic Reviewer / Authorised Decision Maker may decide.
2. Retry/escalation authority was tightened to the synthetic Evaluator and Administrator.
3. Record-shape guards were added after verification.

---

## Preserve the material experimental deviations

1. A rule-pack-declared indeterminate condition was added.
2. An evidence/input status of provided / failed was needed to distinguish `not_satisfied` from `insufficient_evidence` without inventing scoring.
3. `retry_pending` and manual-review escalation audit events were added.
4. `partially_satisfied` exists in the candidate model but is not currently produced, because no defensible semantics for partial satisfaction were established.
5. Evaluation-level `not_applicable` is unreachable, because applicability correctly gates evaluation before RuleEvaluation creation.
6. RuleContext contains a free-form operational-state field solely as a demonstration boundary outside the candidate spine.

---

## Open questions for archaeological challenge

Not resolved here. Recorded explicitly for later cross-corpus investigation.

1. **How should compound requirements be represented?**
   AND · OR · nested requirement groups · mandatory versus optional inputs · dependencies between requirements.
2. **Is `partially_satisfied` genuinely required?**
   Search the archaeological corpus for defensible semantics. Do not introduce percentages or weighting merely to preserve the outcome.
3. **Is the RuleInputSet abstraction sufficient** for real evidentiary evaluation across the existing verticals?
4. **Do real implementations support applicability** as a genuinely separate reusable concept?
5. **How do existing systems handle rules changing over time** — effective dates, supersession and historical evaluations?
6. **How are missing, unavailable, failed and contradictory inputs represented** across the corpus?
7. **Where do existing implementations incorrectly allow evaluation results to mutate authoritative operational state?**
8. **How are exceptions and overrides actually represented** — context-specific, or rule-changing?
9. **What authority / permission concepts recur across the corpus**, and what belongs in the future Identity / Authority / Permissions vertebra rather than Rules & Evaluation?
10. **What reusable Rules & Evaluation primitive is missing completely** from this candidate?
11. **Does the candidate still work when the parcel vertical supplies** a more realistic hub / regional-sortation / depot / route topology without modifying the shared engine?
12. **Do Premiso, DataWinder, CaseTracker, Campaign/community and other corpus implementations** independently support this proposed candidate shape?

---

## Final experiment conclusion

**Candidate Vertebra 2 Experiment 01 passed as an implementation experiment.**

**SF-SPINE-002 is NOT YET FOUND.**

Its next stage is:

**cross-corpus archaeology → attempted falsification → KEEP / COMBINE / CONNECT / REWRITE / ADD / DROP → revised candidate → devil's-advocate review → only then potential canonical specification.**

---

## Close-out constraints honoured

No features added. The evaluator was not amended to resolve the open questions. The synthetic corpus is unchanged. Successful history was neither rerun nor rewritten.
