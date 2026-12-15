# Batch421 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Two shorter sources reviewed in full; six longer sources reviewed via selected declarations/assertions only.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| w01-inflation-r2-trend-date-refresh-r1.test.mjs | c1e1e2b68cc5e1e174b9145bf2431af43d0a9b09 | Pure, idempotent date repair using stored score and existing checkpoint; rejects malformed inputs. |
| w01-inflation-risk-hero-initial-score-r1.test.mjs | 830a8a5a88d0f9815a26ea59bc20473b44d70ba1 | Stored score on initial render; scoped animation override and existing chart preservation. |
| w01-official-consumption-gap-publication.test.mjs | 05f36e2c7d686335eef3c38da80f4626af879fb6 | Exact official gap admission, null preservation, no reweighting, CAS publication and independent history. |
| w03-paid-private-regression.test.mjs | 38088214223bca00d27569cb4c620ee81feb6496 | Existing fixture regression suite imported into normal Node CI; dependency not reviewed. |
| w04-dol-national-date-and-partial-protection.test.mjs | 83ff1b4d376c03d088a5e2877119a5baf85db9a1 | Strict dates, missing versus zero, valid partial rows and immutable raw-response evidence. |
| w04-r54-production-ui-readonly-r1.mjs | 44287a126f49729d155469905ff0d1eb3d47b68c | Read-only production API/UI identity, latest date and score parity, browser error checks. |
| w04-r54-touch-local-r1.mjs | 05fc98f54af2c19a6170fae90112e383673c94e1 | Local touch tooltip lifecycle, desktop hover separation and browser error checks. |
| w05-bea-production-readonly-r1.mjs | 599843ff6679c2a6f6d76b6031d6484269189a72 | Stored API freshness, provenance, publication timestamp and chart geometry parity across viewports. |

## Reuse and authority boundaries
- Candidates: idempotent repair, initial display parity, exact-gap admission, fixture suite reuse, immutable partial evidence, UI/API parity, touch lifecycle and chart geometry verification.
- Dedicated market rules, provider rights, publication permissions and stored-data contracts remain unchanged. No tests executed, provider calls, browser execution, database writes or operational changes. Unread assertions and dependencies not certified.

## Inventory
- Product 2043; Controller 292; total 2335; MJS 2319/3485 (66.54%); remaining 1166; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch422, next eight unregistered Product MJS.
