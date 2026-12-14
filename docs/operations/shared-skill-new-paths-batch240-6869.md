# #6869 Shared skill survey — Batch240

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch239 commit: `b68fb22fa0c588cc0bc4e4df950fa9a0eada2ed1`.
- Previous Batch239 ledger blob: `2a1ffeabc38f8922882a1ed598274c431d5f0456`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,151 / 3,485 = 33.03%, Controller 292 / Product 859.
- Eight complete Product test-contract files were reviewed. Each file was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No test execution, scripts, provider/API/database/D1 calls, PC access, scheduler operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Denominator remains inherited historical survey population 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch239 ledger and confirmed Blob SHA `2a1ffeabc38f8922882a1ed598274c431d5f0456`.
- Confirmed dedicated control branch HEAD `b68fb22fa0c588cc0bc4e4df950fa9a0eada2ed1`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 242 #6869 issue comments. All eight final paths have zero exact-path matches.
- Re-fetched Batch217–239 delta ledgers (23 files). All eight final paths have zero exact-path mentions.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–239 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Previously mentioned space-satellite AUM/roster/variable-basket/D1/operational/public-reader assets from Batch239 were excluded. `tests/theme-publication-recovery.test.mjs` was also excluded because Batch226 had already covered it.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-space-satellite-r32-publication.test.mjs` | `4aee076f1d2d069ff28e02bfa335b77d028d09e4` | 8,333 | Builds a 252-date R32 public record from a saved private basket and validates the R2 feed contract. R2 reader has precedence while it is valid and reads only the R2 key; the original R1 key is not read or overwritten. Missing/invalid R2 falls back to the existing R1 score. Publication writes only the new R2 key and verifies public readback; D1 adapter allows only the explicit R2 key/version. | Reusable versioned-feed cutover with backward-compatible read fallback. Keep old key untouched; never let malformed R2 hide an existing valid R1 theme. R32 publication is a separate operation requiring approval; this survey did not publish. |
| 2 | `tests/theme-seven-gmh-r178-private-draft.test.mjs` | `64a57a49a3d44848dde0e94028bc8c8e1af6084f` | 10,763 | Creates an exactly shaped but unpublishable R178 seven-theme draft from SHA-pinned 7×252 private GMH artifacts plus historical overlap parity. Validates 1,764 points, 224 overlap dates and 1,568 matched scores in fixtures; strips raw close/volume data; retains source timestamp from evidence rather than draft creation time. Attested route verifies manifest/checkpoint/raw-page SHA and 14 symbol receipt records; altered pages/pins/timestamps or overlap drift stop attestation. Rights, license, D1 CAS and publication remain false. | Reusable private draft and evidence-attestation boundary. Even fully matched data does not grant commercial rights or publication approval. A new draft timestamp cannot refresh stale source observations. |
| 3 | `tests/theme-seven-gmh-r178-saved-to-cas-r1.test.mjs` | `07ffc81b6b45d23a873c24a5171cab0de3b1961a` | 9,058 | Pins exact manifest/checkpoint/private artifact SHA and observation timestamp, rehashes 14 raw pages, confirms complete checkpoint and old seed parity, and prepares a private R178 draft. The approved once-only operational wrapper refuses missing approved record/verifier before PC reads; synthetic pins or any source/time mismatch stop before D1. Storage fixture permits no unexpected reads/writes. | Reusable one-shot authorized-wrapper gate. Source pins alone are not operator license; approval must be independently verified before reading saved PC files or touching storage. The private preparation is not a D1 commit. |
| 4 | `tests/theme-optional-relative-weight-r4.test.mjs` | `3052c190a1c14383c39abfbae945d21a18771c7f` | 5,449 | Generalized maturity-weighted relative ETF basket preserves approved R3 long/short pair weights, uses equal weights for equal-maturity pairs, normalizes many-ETF baskets without fixed count caps, is order-invariant, and calculates weights from day-local session maturity. It rejects insufficient real sessions, missing/non-finite scores, duplicate tickers, unverified scorer parity and single-member input. | Reusable generic relative-weight calculation. Weights are based on actual session maturity and validated score state, not current age retroactively applied to the full series. Output remains provisional/unapproved when scorer parity is not established. |
| 5 | `tests/theme-optional-score-r188.test.mjs` | `accd7da76f504fc3c89c47783f6f8d4f8ff8a132` | 1,339 | Recovered R188 engine returns 252 scores and matches approved R158 trailing scores using identical inputs; requires sufficient 628-session window and rejects missing input. NY15 hourly selector preserves early-close handling, chronological ordering and correct final hourly observation. | Reusable scorer equivalence and price-time selection. Keep engine parity and time-zone/early-close policy locked; a trailing-three compatibility check alone cannot substitute for complete history generation. |
| 6 | `tests/theme-optional-stage.test.mjs` | `e460b2f9b479d01871e2ad367a32212f56846072` | 5,146 | Release staging pins one source commit and includes all transitive imported dependencies with per-asset SHA. It imports the actual staged cycle, verifies an existing release without overwrite and rejects tampering. PC staging does not schedule tasks, collect provider data or write D1; missing manifests are explicitly recorded. Source SHA must be 40-character lowercase hex. | Reusable immutable release snapshot/staging pattern. Staging a release is not execution, activation, scheduling or publication. Existing path is revalidated and never overwritten by a different payload. |
| 7 | `tests/theme-nine-r88-provisional.test.mjs` | `13ac9bc17381fb4394bcab234273fb305b837b50` | 5,183 | R88 provisional overlay preserves nine-theme confirmed history and independently available optional themes. It validates confirmation anchor, legacy model, source hashes, source price mode, freshness, coverage and roster. Missing sidecar retains confirmed/optional data but never falls back to legacy core provisional scores; removed MarketParquet provider publication remains explicitly denied. | Reusable independent provisional sidecar isolation. Sidecar failure must not erase confirmed scores or import stale legacy provisional points. Do not revive a retired provider path to fill missing data. |
| 8 | `tests/theme-independent-provisional.test.mjs` | `1eda39b2d7c15b60e41a6150deddf0cbeb9450f8` | 2,097 | Dashboard projection supports ten confirmed themes while keeping seven independently available provisional series. Newly published themes can participate automatically without a fixed roster gate; null/missing or malformed provisional values remain absent; projection does not mutate input. | Reusable dynamic per-series provisional projection. Separate each series' confirmation and provisional availability; no roster-sized cap and no invented score for an absent series. |

## Cross-file conclusions and reuse boundaries

1. **Versioned publication should use a new key with a read fallback.** R2 is preferred only when independently valid; otherwise retain the existing R1 theme and never mutate the old key during migration.
2. **A private score draft and a public record are different states.** Exact artifact SHA, full history and overlap parity can prove reproducibility, but cannot establish data rights, derived-license permission or publication authorization.
3. **Source-time provenance must not be refreshed by later draft creation.** Use the attested original collection receipt/manifest timestamp and stop when request receipts, raw pages, checkpoint or timestamp do not match.
4. **One-shot operational wrappers require independent approval before any PC or D1 reads.** Synthetic SHA pins and caller-supplied READY labels are insufficient; reject before side effects when approval is missing.
5. **ETF weights must be session-local and order-invariant.** Equal maturity gets equal weights; mixed maturity uses the approved adaptive formula; missing data, duplicate symbols or unverified parity cannot be converted into scores.
6. **Recovered scoring engines need complete output and parity proof.** Match the approved trailing implementation for the same inputs, retain 628-session warm-up and canonical New York regular/early-close price selection.
7. **Release staging is a supply-chain integrity step, not activation.** Pin one source commit, record all transitive dependency hashes, refuse overwrite/tamper and avoid tasks, network collection or D1 writes.
8. **Provisional availability is per-series and independent.** A missing/invalid sidecar cannot roll back confirmed history or reintroduce a retired legacy provisional feed; a new theme can join the dashboard without a fixed catalogue cap when its own data is valid.

These contracts are observed in Product tests. They do not prove current production feed contents, live PC artifacts, legal/commercial rights, current D1 records, successful release activation, or deployed UI behavior.

## Accounting and resume

- Previous cumulative count: **1,151 / 3,485 = 33.03%**, Controller 292 / Product 859.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 242 returned comments: **0**.
- Exact-path overlap with Batch217–239 delta ledgers: **0**.
- New cumulative completed count: **1,159 / 3,485 = 33.26%**.
- New totals: Controller **292** / Product **867**; remaining **2,326**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch240 is static evidence only. No tests/scripts, provider requests/collection, database/D1/API operations, PC access, scheduler operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch241**. Preserve B75–240 source/ledger pins and exclude every previously indexed or mentioned path.
