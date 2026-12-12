# #6869 Batch60 dispatch-branch effect inventory
Pinned branch codex/shared-skill-library-20261212. Sources: controller/operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d; config/operations.json blob 1bdf831c7c6f57b19f57bb2da9d7f8112bb79d11; controller/common.mjs blob c30be898dd62daf9413628ba3111991bb8921763.
## Exact dispatch inventory
- Registry: 77 IDs.
- Exact dispatch branches: 78, including the unregistered `alpaca-quota-readonly` explicit BLOCKED tombstone.
- All 77 registered IDs have a dispatch branch.
- Dispatch is mostly thin delegation. A branch-only scan cannot certify the called module's effects; those remain DELEGATED/NOT_FULLY_AUDITED unless independently reviewed.
## Direct branch effects found in operations.mjs
| Branch | Direct effect | Meaning |
|---|---|---|
| `core-status` | `writeJson` | writes status/evidence JSON via exclusive temp file + atomic rename |
| `employment-r6-collection-evidence-readonly` | `writeJson` | writes report JSON to the selected workspace/report path |
| `core-conflict-proof` | `mkdirSync`, `writeFileSync`, reads | creates isolated fixture directory and lock fixture file; test/proof effect |
| `isolation-proof` | `writeJson`, reads | writes isolated proof result and reads fixture |
| `source-audit` | `fetch` | external HTTP request with timeout and JSON parsing |
| `theme-common-tests` | mkdir/write/spawn/read | creates test fixtures, writes files, launches child process |
The shared `writeJson` helper creates a unique temp file using exclusive create, then atomically renames it; on rename failure it attempts to remove only its own temp file. Therefore report writes are genuine filesystem effects, not in-memory serialization.
## Delegated effect classes
- Confirmed in Batch59: `inflation-a401-private23-readonly` (workspace staging writes + bounded child process); `employment-r6-candidate-stage-readonly` (workspace staging/report writes, child process, conditional durable private evidence writes); `w05-wpsfd42-service-readonly` (workspace source/temp/result writes + child process).
- Remaining thin-delegation branches: their dispatch branch alone does not expose the called module's complete call graph. Keep effect UNKNOWN/DELEGATED until the exact handler and its transitive local imports are inspected. Do not inherit "readonly" from operation name or Grade A.
- `cline-development-proposal` is a multi-stage workflow (approval validation, pinned SDK load, source acquisition, host run, result validation, proposal store). It is not a passive read-only inspector; keep separate as controlled development workflow and do not expose as generic reusable read-only skill.
- `cline-fixed-communication` is a separate communication operation; keep external/side-effect class unresolved until the called module is reviewed.
## Index changes required
Each operation row should have two independent fields:
1. Dispatch shape: INLINE / DELEGATED / BLOCKED_TOMBSTONE.
2. Effect certainty: CONFIRMED / CANDIDATE / UNKNOWN.
And effect dimensions: workspace FS read/write, durable private evidence write, business data write, SQLite read/write, HTTP/API/D1 read/write, process launch/observation, publication/report write.
No automatic classification from suffix, function name or grade.
## Scope and completion
This batch reviewed all 78 dispatch branch boundaries in the pinned source and identified 6 direct branch effect groups plus the 3 delegated modules confirmed in Batch59. It did not complete 66 handler dependency closures; this remains open and is not claimed complete. No new unique path count.
No operation invoked, no tests executed, no production code/workflow/runner/schedule changes. Historical 293/3485 remains provisional; B33–35 36 Controller entries and denominator remain unverified.
Next: review the delegated handler implementations in dependency groups (readback/API group, calendar/source inventory group, Controller/PC observer group, earnings/employment group); record direct call and transitive effect evidence per operation. Recover historical B33–35 evidence separately; don't block current code audit on unrecoverable search-only records.
