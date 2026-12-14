# #6869 Shared skill survey — Batch225

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch224 final correction commit: `835dc4e8ec6906e886ec5f5169e258b19e73cb19`.
- Previous Batch224 final ledger blob: `1a2b0b65d8436b7fe2bce968d13e9ee58d80f7c5`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,031 / 3,485 = 29.58%, Controller 292 / Product 739.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch224 final ledger blob `1a2b0b65d8436b7fe2bce968d13e9ee58d80f7c5`; branch HEAD before Batch225: `835dc4e8ec6906e886ec5f5169e258b19e73cb19`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225b48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 227 #6869 issue comments. Selected exact-path comparison against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries, recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 227 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/pc-quota-runner.test.mjs` | `a8c394920b3f01e1053c6bbfd715380fc9834388` | 10,452 | Maps requests to provider identities without retaining URL query values; supports observe and enforce modes, cooldown and daily quotas, durable provider reservations across independent ledger instances and Node processes. Also verifies approved CNN minute work is lane/source-gated and uses a receipt separate from Core checkpoints. | Quotas must be provider-scoped and shared across processes. Observe mode warns without silently claiming enforcement; enforce mode reserves and blocks before dispatch. Never persist API keys or query secrets. |
| 2 | `tests/pc-writer-employment-r6-auto-collection.test.mjs` | `75b7283e6dba024d74a4ae5ecc77a9c7120fd7fb` | 10,398 | R6 auto-collection is disabled by default, refuses a running source SHA not matching the approved SHA before Core/provider access, delegates to the full release planner rather than a narrow candidate stage, and preserves safe per-group FAIL/PARTIAL/CIRCUIT_OPEN codes and bounded canonical receipts. | Feature enablement and source approval are independent gates. Historical diagnostics cannot fabricate changed-row counts or veto a healthy no-op collection. Do not expose raw error bodies or credential text. |
| 3 | `tests/phase1-kosis-data-diagnostics.test.mjs` | `7f969d15aead60af6e17e7f1c2631bd4813a6c23` | 3,777 | Derives diagnostics from KOSIS item metadata and actual request parameters; caps dimension and payload-key previews; omits API keys and full URLs. Distinguishes EMPTY_ARRAY, empty OBJECT/parser failure, nonnumeric DT and no matching rows while preserving the original result/stop behavior. | Diagnostics should explain the request and result shape without altering selection or collection outcome. Safe codes and bounded metadata only; never serialize credentials or entire untrusted objects. |
| 4 | `tests/phase1-kosis-dimensions.test.mjs` | `9f8d68f66fa9fc6da98d95e43aa82957e762b816` | 3,274 | Builds exact KOSIS OBJ levels for one through eight dimensions, prefers an explicitly identified total, orders values deterministically by metadata rank then ID, avoids parent nodes where possible and rejects nine dimensions, empty/invalid values and unresolved cyclic hierarchies. | Do not invent dimension codes or choose a parent as a leaf. Ambiguous/cyclic metadata must remain unresolved rather than silently selecting an arbitrary category. |
| 5 | `tests/phase1-kosis-period-normalization.test.mjs` | `2aeca923370baefe1e7a62cd05c2d4626ac26f72` | 2,162 | Normalizes KOSIS period metadata with explicit trim/uppercase and deduplication; maps annual raw A to request code Y while retaining the raw selected value; gives Q priority when both annual and quarterly exist; leaves unknown codes visible but unrequested; redacts untrusted metadata values. | Preserve raw and normalized period separately. Unknown metadata must not become a request parameter, and diagnostic strings must not echo arbitrary values or secrets. |
| 6 | `tests/projection-selective-source-r53.test.mjs` | `cb134935889007041dc950800eafc5a82ba75131` | 3,457 | Defines a minimal deterministic input-batch map per projection; selected readers load only requested approved batches and reject unknown keys. Earnings projection accepts only complete READY E1-R5 stored domains and does not read the legacy R4 snapshot. | Projection readers should have least-privilege input scope. Incomplete/partial domains are not projected, and deprecated snapshots cannot silently backfill current methodology. |
| 7 | `tests/provider-endpoint-fingerprint.test.mjs` | `fb02205855e9f594c2ded39057ab8b44a8fc5d9d` | 6,701 | Creates a stable digest from HTTP method plus normalized endpoint host/path, so different API keys, query values or series parameters share an endpoint identity; distinct methods/paths remain distinct. Appends endpoint-only evidence without raw URL/query, handles legacy host-only logs as partial and deduplicates repeated collection events. | Endpoint inventory must not leak secrets and must not overstate path coverage from host-only evidence. Route/status counts must reconcile before increasing observed endpoint totals. |
| 8 | `tests/provider-independent-endpoint-receipts.test.mjs` | `6e748e9b7a607637c91b2192523508f08f8f7102` | 7,838 | Wraps independent provider fetches while preserving the original Response or rethrowing the same network/quota error. Records HTTP and network receipts without key/path/query or error text, rejects unapproved collector identities and stale/unstructured results, excludes retired providers and does not count quota-blocked attempts as contacted endpoints. | Observability must be side-channel only: it cannot alter collection response, turn quota blocks into HTTP failures or authorize unknown collectors. Failed local receipt writes must not prevent the underlying collection. |

## Cross-file conclusions and reuse boundaries

1. **Provider request governance needs shared atomic state.** Provider identity, cooldown and daily quotas must be enforced consistently across independent processes. Observe mode and enforce mode must stay semantically distinct.
2. **Automatic collection requires both explicit enablement and approved source identity.** The full release planner is authoritative; safe per-group diagnostics and receipts must not leak raw errors or infer changed-row counts.
3. **KOSIS diagnostics must be bounded and observational.** Preserve the actual request parameters and distinguish empty payload, parse failure, nonnumeric values and row mismatch without changing source selection or exposing credentials.
4. **KOSIS dimensions and periods require canonical metadata handling.** Explicit totals, deterministic ordering, supported levels, hierarchy validation and raw/normalized period separation prevent guessed parameters or categories.
5. **Projection loaders should use least-privilege batch selection.** Read only the inputs required by the requested projection and accept only complete snapshots for the active methodology version.
6. **Provider endpoint inventory should identify endpoints without identifying credentials.** Fingerprint method/host/path, exclude query strings, reconcile per-route status evidence and treat host-only history as incomplete.
7. **Independent request receipts must never change business behavior.** Preserve the original response/error and keep provider observability separate from quotas, collection outcomes and retired-provider exclusions.

These are reusable contracts observed in test sources. No provider requests, KOSIS collection, R6 employment collection, quota enforcement, PC access, database operations or public projections were executed during this batch.

## Accounting and resume

- Previous cumulative count: **1,031 / 3,485 = 29.58%**, Controller 292 / Product 739.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved selected paths 0.
- Exact-path matches against #6869's 227 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,039 / 3,485 = 29.81%**.
- New totals: Controller **292** / Product **747**; remaining **2,446**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch225 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch226**. Preserve B75–225 source/ledger pins and exclude every previously indexed or mentioned path.
