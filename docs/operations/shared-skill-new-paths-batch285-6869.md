# Batch285 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B284, 1,239 records (Controller 292 / Product 947), MJS 1,223; branch HEAD before this batch `47ba4605436ef2138f2c4f44c20b1edfabcad7b0`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Seven directly/adjacently relevant test files inspected; one SEC earnings R3 provider test path was not found in the fixed tree. Tests executed: **0**. No runtime or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/sec-earnings-e1-r2-provider.mjs` | `4cc200174d109e3cc2cafdbcf697e54a16eb9916` | Parses current constituents/CIKs from Wikipedia, maps issuer identity to SEC XBRL frames, screens mature comparable periods and partial data. **Common candidate:** issuer-key normalization, nested HTML-table parsing and mature-period alignment. **Domain-only:** S&P universe bounds, SEC tags, 75-day maturity and E1-R2 logic; network capable. Attribution includes Wikipedia CC BY-SA. |
| `lib/market-score/sec-earnings-e1-r3-provider.mjs` | `ab2ab6050e5ea77bc13339f33e10e6dd36a40424` | Extends SEC frames with filing provenance, comparable quarter checks, bounded parallel fan-out, refresh/D1 storage integration and partial outcomes. **Common candidate:** provenance-preserving fact selection, bounded concurrency and idempotent refresh patterns. **Domain-only:** SEC earnings frames, E1-R3, D1 lifecycle and refresh cadence; network/storage capable. |
| `lib/market-score/sec-earnings-e1-r4-provider.mjs` | `fa7557b5c4227ca785a3fdfdc495d1ec1d6b7988` | R4 adds SEC resource/request identity assessment and safe resource gating to the E1-R3 flow; preserves frame comparability and bounded requests. **Strong common candidate:** request identity, resource assessment before network action, safe fallback on assessment failures. **Domain-only:** SEC host, frame contracts, earnings model and D1 store. |
| `lib/market-score/sec-fund-flow-r1-provider.mjs` | `150477dce3eed01778e88d492118f64b104486e1` | Resolves exactly one allowed SEC JSON/XLSX release link, validates SEC host/date, parses four approved fund-flow series, and returns explicit partial status. **Common candidate:** allowlisted URL resolution, unique-candidate checks and strict dated-source parsing. **Domain-only:** SEC registered-fund tables, series and units; fetch capable. |
| `lib/market-score/sec-fund-flow-vintage-catalog-r1.mjs` | `758b1f042ec499d1eb4040816dbb11cfc8c2e52e` | Immutable SEC quarterly period/availability/filing-cutoff catalog with ascending chronology and approved HTTPS XLSX validation. **Strong common candidate:** vintage registry and temporal monotonicity validation. **Domain-only:** fixed SEC release history and support-data links. |
| `lib/market-score/sec-fund-flow-xlsx-r1.mjs` | `50ad75f51f59e8d0c1bf6c6095a6e3b22f3402de` | Bounded OOXML/ZIP parser with central directory/range checks, size caps, shared strings/cell parsing and exact Table 3.2 matrix checks. **Common candidate:** bounded archive parsing, structural XML checks and fail-closed tabular validation. **Domain-only:** SEC workbook layout, Table 3.2 labels, periods and units. |
| `lib/market-score/sector-fear-greed-r1-inputs.mjs` | `b4a35842664fd5b7aab4e195469ed34eaa25596b` | CSV parser maps current S&P constituents to GICS sector, rejects duplicates/unknown sectors, normalizes stored daily rows and flags non-PIT current-universe data. **Common candidate:** strict schema mapping, conflict rejection and explicit PIT limitation flags. **Domain-only:** GICS map, S&P universe and sector inputs. |
| `lib/market-score/sector-fear-greed-r1-shadow.mjs` | `2f0e67a4f36a0545e720d25812b8fdd752cebe86` | Pure six-axis sector fear/greed shadow score with 756-observation reference, fixed weights, sector ETF/GICS map and normalized price/breadth/demand components. **Common candidate:** fixed-weight multi-axis model and minimum-history confidence gate. **Domain-only:** sector ETFs, GICS groups, six factors, weights and shadow-only methodology. |

## Static test inspection

- `tests/market-score-sec-earnings-e1-r2-provider.test.mjs`: mature SEC frame, Wikipedia constituent/CIK parser and provider fixture behavior.
- `tests/market-score-sec-fund-flow-r1-provider.test.mjs`: unique dated SEC JSON link, release date, series parsing and partial outcomes.
- `tests/market-score-sec-fund-flow-r1-wiring.test.mjs`: official SEC adapter/host wiring and normalized raw-row-only collector boundary.
- `tests/sec-fund-flow-current-xlsx.test.mjs`: 87-month matrix, date/percent conversion, zero/sign preservation and fail-closed sparse/duplicate/period mismatch.
- `tests/sector-fear-greed-r1-inputs.test.mjs`: GICS universe parser, unknown sector rejection and stored input normalization.
- `tests/sector-fear-greed-r1-readiness.test.mjs`: component readiness, options gating, zero provider calls and no public mutation.
- `tests/sector-fear-greed-r1-shadow.test.mjs`: fixed six-axis weights, 756-observation threshold and component calculations.
- No direct `sec-earnings-e1-r3-provider` or `sec-earnings-e1-r4-provider` test file was found by fixed-tree filename scan. The R2 provider test is adjacent coverage only; it does not verify R3/R4-specific logic.
- Tests inspected only; **none executed**. No CI or runtime behavior is claimed.

## Reuse decision

- **Extractable design patterns:** stable issuer identity mapping; bounded parallel work; filing-date and observation-date provenance; unique allowlisted URL resolution; immutable vintage catalog with chronology checks; bounded ZIP/XML parser; schema-first CSV and unknown-category rejection; explicit PIT limitation; fixed-weight multi-axis aggregation with minimum history.
- **Remain domain-scoped:** SEC XBRL tags/frame rules, E1-R2/R3/R4 formulas and D1 refresh, SEC fund-flow series/units/releases, S&P/GICS sector mappings, sector ETF identities and fear/greed weights.
- SEC and XLSX providers perform network/storage-adjacent work; they were not invoked. The XLSX parser was code-inspected only and no workbook was downloaded or parsed in this batch. No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **7**; test files unavailable for R3/R4 direct modules: **2**; tests executed: **0**.
- No SEC/provider/network invocation, XLSX download/parsing, D1/DB write, PC operation, score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,247** (Controller 292 / Product 955).
- MJS: **1,231**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,231/3,485 = 35.32%**; remaining **2,254**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
