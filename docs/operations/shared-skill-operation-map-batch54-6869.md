# #6869 Batch54 operation registry to dispatch reconciliation
Pinned branch codex/shared-skill-library-20261212; source files: config/operations.json blob 1bdf831c7c6f57b19f57bb2da9d7f8112bb79d11; controller/operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d.
Static exact-string comparison:
- Registered operation IDs: 77.
- Exact request.operation === 'id' handler branches: 78 unique.
- All 77 registered IDs have a dispatch branch (missing: 0).
- One extra branch: alpaca-quota-readonly. It is an explicit BLOCKED tombstone returning PROVIDER_REMOVED_ALPACA_REQUEST_DENIED, not registered as an executable operation.
- Result: registry-to-dispatch coverage 77/77; extra branch is deliberate deny behavior, not an orphan executable.
Registry fields observed: id, grade, timeoutSeconds, resource, optional minimumFreeMiB. No input/output schema, effects, dependencies, evidence/test paths or version metadata. Thus it cannot alone produce a complete reusable skill catalog.
## Minimal read-only index design
Generate index deterministically by joining existing registry metadata with exact dispatch identifiers and source symbol/import references. Preserve:
- operation id, source repository/branch/SHA;
- grade/resource/timeout/minimum memory;
- handler source path and called exported symbol;
- input contract pointer (common.validateRequest + handler-specific branch);
- effect class (filesystem/API/D1/network/process) from source review, never infer read-only from grade alone;
- result codes/schema and evidence/test paths;
- deprecated/blocked tombstone status.
The index is informational only. Do not change operations.json, handler dispatch, request schema, grade, resource policy, permissions, or controller behavior. No runtime discovery or dynamic import.
Historical ledger: 293/3485 remains provisional; 257 unique paths in available ledgers, 36 Controller historical entries from missing B33–35 unenumerated, denominator 3485 unverified. No new path credit. No tests or operations run, no production changes.
Next: recover missing B33–35 original ledger/history; verify repository inventory denominator. After that, prepare a generated sample index in docs only and compare its output to hand-audited operation map.
