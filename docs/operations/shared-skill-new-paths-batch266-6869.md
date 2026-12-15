# Batch266 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B265, Blob SHA `825fad2056eccc6fdd7ace71d123d99af37e02dc`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,087 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Six supporting test files inspected statically; **no tests executed**. The S2.1, latest-provisional, stored-input/publication and EarningsAPI D+30 calendar contracts have direct or closely related tests. No dedicated direct test was identified for latest-record validator, supply-R9 components, or private earnings projection read-only builder; the latter is indirectly exercised by the private calendar display/publication path.

## Selected assets

1. `lib/diagnostic-layer/stagflation-inputs.mjs` — Describes ten S2.1 input signals, derives signal display history from the approved calculation output, validates exact 13-point input series and emits a public-field allowlist. It does not recalculate or alter the score.
   - Source Blob SHA: `e2f729357478cdcdb8898ee561ea3c265ee2512f`
   - Test evidence: `tests/stagflation-inputs.test.mjs` (Blob SHA `68c9d980b56a00ef8338bd23cccb7c19a986b20c`; inspected only).
2. `lib/diagnostic-layer/stagflation-latest-provisional.mjs` — Computes an explicitly provisional latest-published-inputs S2.1 combination from the latest actual observation month per series, enforcing 120-month reference history and fail-closed missing/stale/future conditions. It is not a common-month confirmed score or forecast.
   - Source Blob SHA: `1a1c1054c96307a71f25a7567a33719c9574ddd9`
   - Test evidence: `tests/stagflation-latest-provisional.test.mjs` (Blob SHA `4eb59b87287c56fbdb8fa67acedf6f212edd01c1`; inspected only).
3. `lib/diagnostic-layer/stagflation-latest-record.mjs` — Validates the separately authorized provisional record, timestamp/signature/input-month envelope, axes and derived joint-risk/score parity, as well as monotonic bounded history. This is a domain-specific publication validator; authorization must remain caller-controlled.
   - Source Blob SHA: `1bffd263e64a84b0ce6de076770e3abcacbb4ac3`
   - Supporting test evidence: `tests/stagflation-latest-publication.test.mjs` (Blob SHA `d072ecffcd642b392d8ea4429c7a0aae7f8fe371`; inspected only).
4. `lib/diagnostic-layer/stagflation-s21.mjs` — Stored-data-only S2.1 research calculator over eight approved series, 120-month percentile references and 13-point smoothed history. Explicitly labels current-vintage reconstruction as not PIT and refuses incomplete, duplicate, invalid or future data.
   - Source Blob SHA: `47e4a58886dfc3c9298ad912536611054b818ba1`
   - Test evidence: `tests/stagflation-s21.test.mjs` (Blob SHA `c323c632758052c64ae4e9f87a12c9dfdbf98e9c`; inspected only).
5. `lib/diagnostic-layer/supply-r9-components.mjs` — Builds monthly supply-shock indicators for GSCPI, oil, gasoline, copper, industrial production and headline/core CPI spread, then applies a trailing 240-month / minimum 60-valid-observation percentile contract. Methodology-specific and current-vintage only.
   - Source Blob SHA: `d5b7a55c0ecea223732679e9b81dcbe7968d036a`
   - Direct module test: not identified among reviewed pinned tests; no execution evidence.
6. `lib/earnings-api-calendar.mjs` — Validates NY-day and bounded calendar windows, ticker/date payloads and rights metadata; collects 14-day or opt-in D+30 vendor events with one-attempt-per-NY-day checkpoint, saved raw body and readback. Network and private-storage effects occur only when invoked.
   - Source Blob SHA: `4530407da60f17373906222686c7c2351730f1ae`
   - Test evidence: `tests/earnings-api-forward30.test.mjs` (Blob SHA `bb5e6e4d001813061368580939199c6be5c20cc8`; inspected only).
7. `lib/earnings-api-display.mjs` — Converts private vendor event snapshots into own-site HTML only, validates 14-day coverage, hides vendor raw JSON/earnings values and keeps events unconfirmed; applies issuer and duplicate review to display. It is not a public JSON or redistribution permission.
   - Source Blob SHA: `b08ca77184f3d1da2407595002abf3c1bc6e2c27`
   - Supporting tests: `tests/earnings-api-forward30.test.mjs` plus `tests/stagflation-publication.test.mjs` are unrelated; no dedicated display test was identified in this six-file sample. Direct behavior was inspected statically.
8. `lib/earnings-api-private-projection.mjs` — Read-only projection of PC-private stored provider inputs, verifies complete current 14-day window and record count, keeps events unverified and explicitly blocks public display/redistribution. No network or D1 write in the projection helper.
   - Source Blob SHA: `5020fa2ed0f9f2218f208e30b7e6a7541680f3e4`
   - Test evidence: `tests/earnings-api-forward30.test.mjs` was inspected for upstream collection; direct private projection tests not identified.

## Reuse and constraints

- Narrow pure-pattern candidates: exact schema/allowlist validation, strict timestamp and observation-month checks, bounded series-window selection, stable duplicate detection and explicit provisional-vs-confirmed status representation.
- S2.1 and supply R9 are score/methodology-bound. Do not extract their weights, percentile windows, transformations or score policy as generic scoring skills.
- EarningsAPI is a proprietary vendor source. Retain rights checks, PC-private storage scope, API-key secrecy, daily attempt gate, request accounting and vendor-unverified labeling. Private projection/own-site HTML does not authorize public JSON publication or redistribution. No collection, network request or publication was performed in this review.
- No common skill is approved or deployed by this static review; no provider access, local storage, DB/D1 mutation, publication or authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch266

- Unique reviewed paths: **1,095** (Controller **292**, Product **803**).
- MJS reviewed: **1,079**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,079 / 3,485 = 30.96%**; remaining **2,406 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
