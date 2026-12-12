# #6869 Batch53 shared helper call-site and reuse-boundary audit
Pinned branch codex/shared-skill-library-20261212. Existing paths reviewed; no new unique path credit.
| Source | Blob | Reusable primitives / boundary |
|---|---|---|
| controller/common.mjs | c30be898dd62daf9413628ba3111991bb8921763 | digest, need, under, writeJson, errorCode, readAllPages, publicJobLogEnvelope, validateRequest. These are existing shared helpers, not candidates to duplicate. under uses resolved-root prefix guard; writeJson exclusive temp + rename; readAllPages bounded 100 pages and requires array. |
| tools/maintenance-contract.mjs | 809f0ea956cf737b55527eea724c7a541d40e4df | 1,940-line domain policy module: approval/manifest/controller update/recovery contracts. Do not extract or generalize without distinct independent callers; preserve operation-specific constraints. |
| tools/independent-cas-projection.mjs | e21dab149fc9db10e8e79b9c6e7322549a9e0711 | bounded recursive public evidence projection, private-field omission, strict type/range/hash allowlist, return completeness. Generic-looking but public CAS policy and consumption-specific exceptions make direct extraction unsafe. |
| controller/issue-lifecycle-review-evidence.mjs | 385ad8b0d69fdc2f9f5b916f0cb40892af8d6132 | exact PC run provenance + JSON/TXT scalar pair + bot comment receipt verification. Domain-specific job identity; reuse as a module, not generalized to arbitrary workflows. |
| tools/pc-work-monitor.ps1 | 6d847b8568a5124af1c6df82d57535e7dc996ba3 | PowerShell read-only file observer. Keep path/reparse guards and bounds; no confirmed independent consumer to justify extraction. |
| tools/runner-watchdog.mjs | b91a2a92551d3185d326842ce689ca1a3ffb581b | Node process/recovery/handoff orchestration, fixed paths and allowlists. Control-plane specific; do not convert to general task runner.
## Reuse findings
1. No evidence of duplicate implementations among these six modules sufficient to justify a new shared runtime.
2. Prefer direct imports of existing common.mjs helpers and evidence modules.
3. A metadata index can reference existing symbols, immutable blob SHAs, callers and tests. It must not wrap or copy the execution allowlist, approval policy, request schema, leases or result contracts.
4. For any candidate to become generic, require at least two unrelated call sites, identical input/output/error semantics, tests for malformed/boundary input, and explicit no-effect/effect classification. These are design selection criteria, not additional execution gates.
5. Existing public evidence projection has domain-specific fields and private omission logic; no broad recursive "sanitize" replacement.
No operations invoked; no tests executed; no production changes. Historical total remains provisional 293/3485 (8.41%); 36 Controller entries from B33–35 and denominator unverified. No new unique paths counted.
Next: verify B33–35 historical records from original branch commits if reachable; audit whether metadata index can be generated read-only from existing operations.json and exported symbols without changing execution policy.
