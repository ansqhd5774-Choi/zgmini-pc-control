# Batch262 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B261, Blob SHA `ddbbedaef02d81cce67749be05eb9378835d5261`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,055 prior canonical records. Exact-path duplicates: **0**.
- Every source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Seven corresponding test files inspected. The consumption accepted-window module has no exact-name direct test in the pinned tree; this is recorded as test-evidence gap. **No tests executed**.

## Selected assets

1. `lib/asset-bubble-stored-display-r4.mjs` — Verifies published R9/R10 score and trend gates; no recalculation, reweighting or synthetic observations.
   - Source Blob SHA: `ccbdb35ebcbedfaa4f8d437ac2ed6914192ba970`
   - Test evidence: `tests/r4-asset-bubble-stored-display-46.test.mjs` (Blob SHA `a896ca4ba98c3cc4354622b9b73eb3246e2b6b99`; inspected only)
2. `lib/community-chat-r1.mjs` — Pure validation and rate-limit predicates for nickname/body drafts; no sending or storage.
   - Source Blob SHA: `3f4c4f98ee740e154c8abd425f01fc8690d2b8af`
   - Test evidence: `tests/community-chat-r1.test.mjs` (Blob SHA `8f9bcc48f221ab9b39991b7787d29ce649dcf7b8`; inspected only)
3. `lib/company-registered-work.mjs` — Selects approved collection/publication scopes from retained registry candidates without granting authority.
   - Source Blob SHA: `71c69ed8bf416478264dc3d8dc1b0f8860e5797a`
   - Test evidence: `tests/company-registered-work.test.mjs` (Blob SHA `e1c5d7c049a63dbba007b1db718731769144dedb`; inspected only)
4. `lib/consumption-accepted-display-window.mjs` — Projects verified current-vintage consumption series and official gaps into calendar windows without splicing accepted headlines.
   - Source Blob SHA: `75b824d2783f7caf27495d33dab7ffc49a03c24b`
   - Test evidence: direct test not found; no execution evidence
5. `lib/credit-risk-stored-display-r4.mjs` — Verifies stored credit-risk score/history consistency and display window; no score recomputation.
   - Source Blob SHA: `cac62c016267c3d5d2b6da61f54081f80f4247cd`
   - Test evidence: `tests/r4-credit-risk-stored-display-44.test.mjs` (Blob SHA `73192ffddf1328ddc817f542fd8067cf0c6998bb`; inspected only)
6. `lib/dashboard-chart-startup.mjs` — Defers chart initialization until intro dialog paint/close with requestAnimationFrame and cleanup.
   - Source Blob SHA: `27ca44a8d3ff53d4a545584c5dd20f8b9f93ab0e`
   - Test evidence: `tests/dashboard-chart-startup-r8.test.mjs` (Blob SHA `8be7f42757c8d0e5e1b3b36eae885748673d31d2`; inspected only)
7. `lib/debt-risk-stored-display-r4.mjs` — Checks published/recalculated debt score, actual as-of trend point and no-interpolation contract.
   - Source Blob SHA: `5f52727f47518cc53116927ab0a89e7946bcbfd0`
   - Test evidence: `tests/r4-debt-risk-stored-display-47.test.mjs` (Blob SHA `839281519c4c7f1e5178d3fad107753cd6c2d09a`; inspected only)
8. `lib/diagnostic-layer/functional-connection-display.mjs` — Validates complete, fresh public API/HTTP connection aggregates and derives healthy/partial/unknown display.
   - Source Blob SHA: `7af4383822c06990b9305e7ca22e0312fd371557`
   - Test evidence: `tests/functional-connection-display.test.mjs` (Blob SHA `a70e002a16cb9d38ee9284221aa56d2307c24fb3`; inspected only)

## Reuse and constraints

- Narrow general-purpose patterns: chat draft normalization/rate predicate (caller still owns moderation, identity, persistence and enforcement); chart startup deferral/disposal (caller supplies DOM/RAF capability); exact-shape aggregate validation.
- Domain-bound display modules: Asset Bubble, consumption, credit and debt gates are tightly coupled to published methodology/version/source/freshness/no-lookahead contracts. They are not general scoring engines and must not be detached from their Product schemas.
- Company registered-work selector is candidate-to-approved-scope reconciliation only. It cannot grant registry, collection, publication or provider execution rights.
- No common skill is approved or deployed by this static review; no capability or side effect was extracted or enabled.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch262

- Unique reviewed paths: **1,063** (Controller **292**, Product **771**).
- MJS reviewed: **1,047**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,047 / 3,485 = 30.04%**; remaining **2,438 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, network/provider requests, community chat submissions, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
