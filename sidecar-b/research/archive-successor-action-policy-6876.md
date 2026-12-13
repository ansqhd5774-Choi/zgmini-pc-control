# Archive Native/Legacy action projection — research only

Module: `archive-successor-action-policy-6876.mjs`

This is a pure decision projection. It has no IO and every positive result keeps `effectAuthorized:false`. It cannot be wired to the operating Archive runner.

## Decision table

| Evidence | Projection | Allowed interpretation |
|---|---|---|
| Complete same-invocation Native receipt + result lineage + required effects + consumer ownership | `NATIVE_VERIFIED` | Candidate to suppress duplicate Archive only |
| Explicit Legacy invocation receipt + same run/cycle/source + child exit 0 + restore/consumer ownership | `LEGACY_VERIFIED` | Preserve Legacy Archive behavior |
| Native evidence missing, stale, mixed or incomplete | `UNKNOWN` | Block mode decision; do not infer Legacy |
| Native and Legacy claims both present | `UNKNOWN` | Ambiguous |
| Failed/partial/cancelled Core result | `FAILED` | Preserve non-success semantics and legacy failure contract |

## Important raw-schema limitation

The source inspection previously recorded for `scripts/pc-writer/local-cycle.mjs` identified these existing fields: `report.lane='core'`, `report.coreCheckoutSourceSha`, `report.coreCycleId`, `report.coreOriginEvidence`, optional `coreReleaseExecution` (schema `ZGMINI_CORE_RELEASE_EXECUTION_V1`) and `coreResultLineage` tied to collection/Writer stdout and same Cycle/source. It also found no raw `completed.executionMode` field, and Legacy fallback does not currently issue a separate `ZGMINI_LEGACY_CORE_INVOCATION_V1` receipt.

The field sets used in this pure policy are therefore a **normalized review projection**, not a claim that the raw production receipts already contain those exact top-level fields or nested members. The raw source commit cited in prior notes could not be fetched from the connected GitHub repository in this session (commit lookup returned NOT_FOUND). Before an adapter is implemented, obtain the exact source from its owning repository and map each raw field with immutable source/blob evidence. Any absent field stays UNKNOWN. The synthetic Legacy schema remains an expected future proof contract, not an existing receipt.

## Test evidence and limitations

29 TAP cases were executed locally with Node v22.16.0 against a local mirror of the policy/test source: 29 pass, 0 fail. The local mirror Git blob IDs did not match the GitHub-hosted blobs, so this is not claimed as byte-identical execution of the remote files. A Windows verification packet is provided to fetch exact remote blobs, verify them with `git hash-object`, run syntax checks and execute Node tests in a temporary directory. Its result is pending.

## Explicitly not implemented

- no raw-receipt adapter or Windows owner runner;
- no event/approver authentication, independent approval, anti-replay or Workflow;
- no Archive runtime replacement or existing Sidecar/Receiver/Adapter modification;
- no Task start, forced execution, provider, DB, D1, data repair, migration or install;
- no execution effect authorization.
