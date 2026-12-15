# Batch288 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B287, 1,263 records (Controller 292 / Product 971), MJS 1,247; branch HEAD before this batch `4a97c1b35987513d165ac4944b84e1009e22e12a`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Seven corresponding/adjacent tests inspected statically; direct `theme-etf-dashboard` test path not found. Tests executed: **0**. No runtime, CI or operational pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/w05-audit/compare-five-public-readbacks-r1.mjs` | `90b1a1419109c804926b6b41fedee474ef6a84c0` | Pure offline comparison of independently supplied D1/API readbacks for five fixed slots, exact-key/body/time checks, schema-specific projections and explicit unverified states. **Common candidate:** cross-system evidence comparison with exact identity and bounded time window. **Domain boundary:** five ZGMINI public-readback contracts; supplied fixtures do not attest acquisition. |
| `lib/w05-audit/five-key-inplace-readback-prework-r12.mjs` | `1d9977af716132b8a7ccdd72eae8f619353a6a80` | Protected-environment prework with frozen SELECT-only SQL/keys, owner-provided D1/API readers, body-size cap and sanitized receipts. **Common candidate:** exact-query allowlist, read-only adapter and data-minimizing evidence output. **Domain boundary:** five W05 slots and approved Writer client; no credential/operation authorization. |
| `lib/w05-audit/five-key-public-api-reader-r1.mjs` | `1f56c76c28111cd5af8b797ab252f5cf348dc0df` | Five literal GET destinations, redirect denial, 12-second timeout, streamed 1.8 MB cap, strict JSON content/type/shape and sanitized theme marker. **Strong common candidate:** destination allowlist, bounded streaming response and redirect-safe fetch. **Domain boundary:** fixed public API endpoints and W05 response schema; function will perform network I/O only when invoked. |
| `lib/w06-readback-evidence-reconcile-r1.mjs` | `4b0dc227f9855549c0f418f755b72874b221b681` | Pure comparator reconciles supplied SQLite/D1 archive rows with public 1D/1W points, preserves exact scores and emits UNVERIFIED on mismatch. Explicitly cannot prove readback acquisition/freshness. **Common candidate:** independent evidence reconciliation and fail-closed multi-view consistency. **Domain boundary:** observed archive/period contracts; inputs supplied by caller. |
| `lib/recession-stored-display-r4.mjs` | `c6494048b352966b11e4884a8277e017bb22e3d2` | Presentation-only R13 current-vintage status/score/trend gate, strict date/score bounds, conflict rejection and calendar display without synthetic tail. **Common candidate:** display gating by version/freshness/lineage and safe trend projection. **Domain boundary:** Recession R13 current-vintage schema. |
| `lib/theme-configured-merge.mjs` | `b5ee0c3ae8ea994179764ad50531bdac751e6bfc` | Merges legacy and configured READY themes by stable ID/name, preserves legacy results, rejects duplicate labels and composes provisional points without hard-coded theme cap. **Common candidate:** additive configuration merge with identity conflict protection and graceful optional-source behavior. **Domain boundary:** theme feed shape and provisional semantics. |
| `lib/theme-etf-dashboard.mjs` | `0d8eea4dc2c2fc4a1b25550912fff9ae94369e5f` | Builds dashboard series only from stored READY themes with 252-point validated history, unique names and compatible calendars; deterministically assigns colors and carefully merges per-theme provisional points. **Common candidate:** validated dynamic series generation and per-entity overlay merge. **Domain boundary:** theme catalog, UI palette, 252-session feed and chart shape. |
| `lib/theme-tooltip-rows.mjs` | `22726a6b35384f257d490a1d2aa25f19b183ad42` | Creates one tooltip row per selected theme/date, suppresses duplicates, represents missing score as null and reports last observed date without mutating source rows. **Common candidate:** deduplicated display projection and explicit missing-value provenance. **Domain boundary:** theme chart row format. |

## Static test inspection

- `tests/w05-run-local-staged-sidecars-r1.test.mjs`: static assertion of W05 hook placement inside the existing Writer publication block and fixed sidecar IDs. Adjacent integration proof, not direct execution of the five-key prework module.
- `tests/w05-stored-sidecar-publication-r1.test.mjs`: offline sidecar preparation/publication contract with fixture remote, readback and bounded payload behavior; adjacent to W05 protected prework.
- `tests/w05-bea-production-readonly-r1.mjs`: production read-only API/browser acceptance, no provider submission or D1 writes; not a direct test of the five-key readers and was only inspected, not run.
- `tests/w06-readback-evidence-reconcile-r1.test.mjs`: matching SQLite/D1/current/1D/1W inputs, mismatch and precision preservation, plus explicit `readbackAcquisitionVerified=false`.
- `tests/r4-recession-stored-display-42.test.mjs`: READY/partial/stale, current-vintage/methodology/date gates, trend conflict and app wiring.
- `tests/theme-configured-merge.test.mjs`: dynamic theme count, duplicate label protection, optional legacy/configured fallback and stale provisional suppression.
- `tests/theme-tooltip-rows.test.mjs`: one row per selected theme, missing score with last-observed date, duplicate suppression and no invented values.
- No direct `theme-etf-dashboard` test file found by fixed-tree filename search. Tests inspected only; **none executed**.

## Reuse decision

- **Extractable design patterns:** fixed-source cross-system readback comparison; exact SQL/key allowlist; read-only owner-supplied adapters; bounded/redirect-denying public fetch; streamed body ceilings; explicit acquisition-vs-comparison distinction; fail-closed evidence reconciliation; version/freshness-gated presentation; additive identity-aware merge; dynamic validated chart series; deduplicated tooltip projections.
- **Remain domain-scoped:** W05 five public slots and Writer client; W06 observed archive period contracts; Recession R13 methodology; theme feed/configuration/provisional semantics and 252-session chart requirements.
- **Critical limits:** W05/W06 comparators validate supplied artifacts; they do not prove acquisition, freshness or production state by themselves. Public API reader performs network I/O only when called; it was not invoked. The Playwright production acceptance script was not run. No code promoted into a global executable skill and no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **7**; direct dashboard test path not found: **1**; tests executed: **0**.
- No API/network request, Playwright/browser run, DB/D1 write, PC operation, scoring, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,271** (Controller 292 / Product 979).
- MJS: **1,255**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,255/3,485 = 36.01%**; remaining **2,230**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
