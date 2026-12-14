# #6869 Shared skill survey — Batch219

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch218 commit: `da110ea11ef486d9879e9cddc87afc1f9dfdb127`.
- Previous Batch218 ledger blob: `32a7387845bc4a063600dda496d96c8def652162`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 983 / 3,485 (28.22%), Controller 292 / Product 691.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the fixed Product commit; all second-read Blob SHAs matched the first-read SHA and pinned recursive tree SHA.
- Static source/test-contract analysis only. No tests or scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch218 ledger blob `32a7387845bc4a063600dda496d96c8def652162`; control branch HEAD before this batch: `da110ea11ef486d9879e9cddc87afc1f9dfdb127`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Baseline Product paths: 124. Consolidated index blob `88bf0d514330f701bf518785629468a825225d48`; checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Fetched all 221 comments from #6869. Selected exact-path comparison against comment bodies returned 0 matches.
- Product source recursive tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; 3,057 entries, `truncated=false`.
- Each selected path exists in the pinned tree and is absent from B75 Product baseline, B76–B164 consolidated Product index, and all 221 issue-comment bodies. Exact-path duplicates: 0.
- Source readback results: 8/8 repeated fetches matched Blob SHA; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/api-connection-privacy-boundary.test.mjs` | `abdc6e544d19d6cc1c6261c5b7c255215b7bad39` | 5,692 | Verifies public API-health routes use a sanitized allowlist projection rather than internal responses; rejects nested provider rosters, endpoint evidence, secret-bearing diagnostics and unverified historical host totals. Missing D1 state returns neutral aggregate data with no-store behavior. | Public routes must disclose only explicitly verified aggregate counts. Internal host identity, request path, raw status and diagnostics never cross the public boundary. |
| 2 | `tests/alpaca-quota-protection.test.mjs` | `ef5ad7cf228cbe960a7288c7eee3181b4da73db4` | 10,739 | Encodes provider-specific hard/warning/reserved quotas, shared ledger reservations across instances, multi-process concurrency ceilings, lock-owner recovery, and retired-provider denial before fetch/reservation. Retired collector tests preserve history/checkpoint and avoid pagination state or quota mutations. | Quota enforcement must be shared across processes and reserve before network dispatch. Never force-release a live owner lock. A retired provider must remain a zero-request path in both observe/enforce modes. |
| 3 | `tests/asset-r10-pit-identity-audit-r1.test.mjs` | `399acd6e2d7403e29fdd6a3a4daec8bfefbdb407` | 11,146 | Exercises point-in-time symbol identity labels over historical membership windows, hashed evidence and identity status. Separates label-identity match from operational promotion gates; a synthetic or exact universe match alone remains non-promotable. | Historical ticker identity and historical universe membership are separate proof obligations. Do not promote an audit solely because sample symbols or membership series match. |
| 4 | `tests/asset-r10-price-quarantine.test.mjs` | `28a556bb528ef83fb2a6e571ba58c947ce2c533b` | 785 | Quarantines affected continuous price windows across corporate-action boundaries such as spin-offs, while leaving unrelated tickers and unaffected periods unchanged. | Moving-average windows must not silently bridge discontinuous security histories. Quarantine should be narrowly keyed to the affected ticker/date boundary. |
| 5 | `tests/breadth-r7-pit-universe.test.mjs` | `c57c9cb0d65e104039e6c7545569d51967e64337` | 9,648 | Normalizes official S&P Global release dates and ticker variants; parses only dated S&P 500 membership events; reconstructs historical universes by reversing additions/deletions; reconciles lagging current membership anchors; preserves anomaly evidence and labels the builder research-only/no-publish. | Current membership must not leak backward into historical dates. Official table rows take precedence over ambiguous mixed-index prose; event consistency anomalies must fail closed and retain evidence. |
| 6 | `tests/candidate-writer-linkage-r3.test.mjs` | `e9aabc04e8c419a431e2512ee0e0030bca7eda74` | 1,616 | Resolves compiled static function linkage through aliases and statically imported shared modules; rejects missing exports and legacy dynamic entry lookup. Uses temporary fixtures and cleans them after evaluation. | Candidate-to-writer routing requires statically resolvable callable exports. A module being loadable or dynamically named is insufficient proof of a valid bridge. |
| 7 | `tests/canonical-https-redirect-r1.test.mjs` | `7f363248698fbe43cc281efed06155da064bd9a8` | 1,325 | Requires canonical HTTP host requests to receive exact HTTPS 308 redirects preserving path/query; canonical HTTPS and noncanonical hosts are untouched; verifies redirect runs before application routing. | Redirect only the exact canonical host and preserve the full URL. Avoid redirect loops or redirecting preview/migration hosts. |
| 8 | `tests/census-runtime-probe.test.mjs` | `574e6dd00e7c83e52acb770bc6b0d1e600946179` | 5,057 | Defines an operator-authenticated read-only Census probe with a single fixed official endpoint, fixed query year, one-request ceiling, zero retries, no persistence/mutation; rejects unauthenticated/non-operator/missing-secret requests before provider dispatch and sanitizes HTTP errors. | Authentication and secret presence are preconditions. Probe must be bounded and observational; never echo API keys or raw upstream body content. |

## Cross-file conclusions and reuse boundaries

1. **Public diagnostic projections need explicit allowlists.** Raw internal endpoint evidence must not be returned to public routes; unverified or incomplete historical status remains neutral/unknown.
2. **Quota controls need a shared atomic reservation model.** Cross-process concurrency, reserved capacity and lock-owner rules are part of the contract. A retired provider gate must precede every request and quota mutation.
3. **Point-in-time identity requires separate provenance.** Ticker identity, membership events, continuous price windows and operational promotion are distinct gates; one matching sample cannot satisfy all.
4. **Historical universe reconstruction must be event-based.** Reverse additions/deletions from official effective dates, prioritize structured official rows, reconcile current-anchor lag and preserve anomaly evidence; keep research-only builders away from production publication.
5. **Writer bridges should be statically auditable.** Resolve aliases to callable exports and fail closed on missing targets or dynamic/uninspectable entry points.
6. **Canonical redirects must be host-scoped and early.** Preserve path/query, use a permanent redirect, and leave HTTPS and noncanonical/preview hosts untouched.
7. **Runtime probes should be operator-gated and strictly bounded.** Authenticate before provider access, cap requests and retries, avoid writes/persistence, and redact all secrets/upstream error bodies.

These are contracts observed in source tests, not evidence that the provider, installed PC, production routes or actual OS-process behavior were executed or newly live-verified in this batch.

## Accounting and resume

- Previous cumulative count: **983 / 3,485 = 28.22%**, Controller 292 / Product 691.
- New full-source reviews: **8 Product paths**; repeated Blob SHA reads matched 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against #6869's 221 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **991 / 3,485 = 28.44%**.
- New totals: Controller **292** / Product **699**; remaining **2,494**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch219 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch220**. Preserve B75–219 source/ledger pins and exclude every previously indexed or mentioned path.
