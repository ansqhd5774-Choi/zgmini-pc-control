# Public Migration / Development Admission Job Inventory

Audit date: 2026-12-01 KST  
Baseline Main: `acf2937ed540cf290c8cef93e62b5d06aafc4ac5`  
Repository: Public; default branch: `main`

## Purpose

This is a **source-level Job inventory**, not permission to execute operational effects. It identifies whether each current workflow Job is source/hosted CI, Owner-authenticated public, mixed Public/Private, or private-only self-hosted. A private predicate is not automatically an error: high-impact operational effects may intentionally remain Private-only.

## Classification rules

- **D — Hosted source/test/observer:** GitHub-hosted job; no operating PC receipt should be a prerequisite for ordinary source development.
- **A — Public Owner read-only/fixed diagnostic:** public route is admitted only through fixed repository/owner/actor and request/source checks; verify the internal validator too.
- **B — Public Owner fixed one-shot effect:** only a pre-existing explicit effect manifest and one-shot constraints can authorize it. A Public predicate alone never activates it.
- **C — Private-only privileged/self-hosted:** keep Private-only unless a separately reviewed Public security design and Owner approval exist.
- **M — Mixed Public/Private:** inspect branch-specific predicates and internal validators before concluding public eligibility.
- **U — Unresolved:** evidence is insufficient; do not silently change the gate.

## Current measured baseline

- Recursive Git tree: 77 active `.github/workflows/*.yml` files, not the former 58 or 76.
- The source search for `github.event.repository.private == true` returned 87 results across active workflows, tests and retired fixtures. This is a search-hit count, **not** a count of unique blocked jobs.
- Main's earlier P0 ACL contract remains in force: ordinary source/Intake CI does not require a live operating-PC ACL receipt; maintenance handoff, Watchdog receipt-path and Native Writer host-proof checks remain scoped.
- Existing batches #4875–#4886 are already merged. This inventory audits current Main and must not repeat their changes.
- Classic branch-protection read failed with HTTP 403 (integration permission unavailable). The readable repository rulesets endpoint returned an empty list in this read. Classic required checks and environment protection therefore remain **UNKNOWN**, not “none”.

## Job matrix

Rows are appended in batches. Predicates below are extracted from the Job source block; multiline YAML conditions and called-program validators require a separate semantic review before any code change.

| Workflow | Job | Runner | Private predicate | Owner/identity marker | Initial classification | Required next check |
|---|---|---|---|---|---|---|

