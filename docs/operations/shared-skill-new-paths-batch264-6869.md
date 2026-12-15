# Batch264 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B263, Blob SHA `c284a8f21da2a669f78c871a8cbcd4c1178dafae`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,071 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Six supporting test files inspected statically; **no tests executed**. The raw-evidence and R10 release-gate tests exercise important guards, while adjacent UI/source-vintage/candidate/evaluation tests corroborate related contracts. No direct test was identified for the R9 component module, the OFR adapter, bond-volatility R6, or diagnostic assembly. Employment R538 has a direct test.

## Selected assets

1. `lib/diagnostic-layer/asset-bubble-r10-history-archive-r4.mjs` — Validates a previously audited five-quarter R10 snapshot against later current-vintage evidence, preserving original provenance, content fingerprint, six factor rows and price-batch identity. It rejects altered score/factor lineage and any evidence of side effects.
   - Source Blob SHA: `4755dd211b21d202d64c4a1916aae2013b5c05a7`
   - Test evidence: `tests/asset-bubble-r10-history-archive-r4.test.mjs` (Blob SHA `411023841b92d2a7156eed2ff5a870c76a99dbe4`; inspected in prior batch) and `tests/asset-r10-source-vintage-r2.test.mjs` (Blob SHA `b5bc2a06399842905b3f3a35442bc3884272bb65`; inspected only).
2. `lib/diagnostic-layer/asset-bubble-r10-raw-evidence-r1.mjs` — Reconstructs raw six-factor evidence from stored sources, enforces complete quarterly price maturity and audited breadth/quality gates, and requires exact parity with an already approved score release. No provider calls, score writes or publication authority.
   - Source Blob SHA: `6619cb4db83f28d477fceb46ba49029f3c47228c`
   - Test evidence: `tests/asset-r10-raw-sidecar-r2.test.mjs` (Blob SHA `f821904d747426d4bdc784347ff929daa49390d5`; inspected only) plus R10 raw/UI contract test `tests/asset-r10-1y-ui-wiring-r2.test.mjs` (Blob SHA `1d555dad7efb0a6ebd3f835875111be561cdc324`; inspected only).
3. `lib/diagnostic-layer/asset-bubble-r10-release-gate.mjs` — Pure dry-run publication predicate. Requires all six components and weighted-score parity; distinguishes explicit unverified-current-vintage acceptance from cleared rights/PIT eligibility and always reports no send/provider/write effects.
   - Source Blob SHA: `2387294dbbec763b1bc578a8219ecdc1d3e87c88`
   - Test evidence: `tests/asset-r10-release-gate.test.mjs` (Blob SHA `146e46b08959861254ea555a04f566b419ce2688`; inspected only).
4. `lib/diagnostic-layer/asset-bubble-r9-components.mjs` — Normalizes quarterly values, calculates R9 price acceleration and speculative-flow indicators, and assembles partial six-factor scores. Duplicate quarter conflicts fail closed; results are explicitly current-vintage/look-ahead-unsafe.
   - Source Blob SHA: `c2ecb67610fbcdba310cac36c7c4624f818e0a75`
   - Direct matching test not located in the selected six files; no execution evidence.
5. `lib/diagnostic-layer/batch-b-official-adapters.mjs` — OFR public API adapter with strict mnemonic allowlist, bounded body size and timeout, structured errors, duplicate-date conflict checks and no inferred release/vintage metadata. It does perform a provider request when invoked, so it is not a pure skill and must remain under existing network and quota policy.
   - Source Blob SHA: `8982f2c98f536a2b0fac1304990647d97c5616d9`
   - Direct matching test not located in selected six files; no execution evidence.
6. `lib/diagnostic-layer/bond-vol-r6-components.mjs` — Calculates sample standard deviation, 20-observation volatility and expanding inverse-percentile scores over normalized Treasury tenor series; joins four tenor legs without fabricating missing rows.
   - Source Blob SHA: `173cb9807e80253a406a28b72083302e0166e146`
   - Direct matching test not located in selected six files; no execution evidence.
7. `lib/diagnostic-layer/diagnostic-assembly.mjs` — Purely assembles existing component scores into domain diagnostic groups and a risk overlay. Missing/nonfinite inputs remain null; this is a ZGMINI scoring-methodology aggregator, not a generic workflow orchestrator.
   - Source Blob SHA: `ad824352bc1a3c5e565cb03aa25e3645a9414e5c`
   - Direct matching test not located in selected six files; no execution evidence.
8. `lib/diagnostic-layer/employment-r538-components.mjs` — Computes employment level/trend and payroll/unemployment shock observations from aligned monthly data, applies an expanding-history threshold and limits current/chart output by as-of date. It is tied to Employment R53.8 methodology.
   - Source Blob SHA: `10a03f91f6a79764fc7bef892963797a6fe0daba`
   - Test evidence: `tests/diagnostic-layer-employment-r538.test.mjs` (Blob SHA `61e3f26a4d170e5aeb690656a9d0cde4ece260d0`; inspected only).

## Reuse and constraints

- Candidate reusable *patterns*, not approved skill packages: fail-closed exact lineage/provenance comparison; bounded HTTP response/timeout handling; strict duplicate-period conflict rejection; pure null-preserving aggregation. Any extraction must retain caller-owned source identity, authentication, quota, rights, method version and as-of constraints.
- Domain-bound assets: R10 historical archive/raw evidence/release gate and R9 scoring keep the six-factor methodology, stored-source digest, audit/rights gates and publication boundaries. OFR adapters retain provider allowlist, network/quota constraints and unknown release/vintage markers. Bond volatility and Employment R53.8 retain their calculation windows and formula version. Diagnostic assembly remains attached to existing score contracts.
- No common skill is approved or deployed by this static review. No provider call, shell action, DB/D1 write, score write, publication or authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch264

- Unique reviewed paths: **1,079** (Controller **292**, Product **787**).
- MJS reviewed: **1,063**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,063 / 3,485 = 30.50%**; remaining **2,422 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
