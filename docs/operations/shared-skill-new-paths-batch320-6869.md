# Batch320 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| inflation-causal-candidate-core-bridge.mjs | 34ecc45aa1b54727c08743fe4d71f77c7a9bb09f | Release-event planning, disabled-by-default Core adapter, one-shot bootstrap and recovery admission, durable attempt checkpoint, quota injection, processed pointer advances only on saved newer observation. |
| inflation-causal-candidate-core-bridge.test.mjs | 34310bbf58368335dbf1037862aff52c282f3026 | Fixture tests for approval, official event matching, one-shot recovery, cooldown, failed checkpoint persistence, provider isolation and readback-based advancement. |
| inflation-causal-candidate-eia-gasoline.mjs | 76b3472640194c1724fa3cc10ab1204cfb2a2613 | Fixed weekly national gasoline selector, strict date/unit/value checks, missing-value separation, bounded quota GET, raw hash archive and staged merge/readback. |
| inflation-causal-candidate-eia-gasoline.test.mjs | 0df5401d99ee18800a1383dc6ceae29b880a1635 | Three fixture tests for selector/units/missing values, revision merge and credential/quota guard with prior-data preservation. |
| inflation-causal-candidate-fed-g17.mjs | 56ecb3103cf6d14e747a297181edd021a19b96db | Fixed official GMF text-section parser, duplicate/invalid row rejection, bounded streamed GET, content-addressed archive and merged local output readback. |
| inflation-causal-candidate-fed-g17.test.mjs | cf6c05d189988d9a45503af11a0629644c13692b | Four fixture tests for GMF section isolation, invalid rows, archive hash and revision preservation, unauthorized base refusal. |
| inflation-causal-candidate-manual-official-r1.mjs | b2f104383fcbe8f056318e6f93ef4a0bb0ca1e26 | Explicit static official GET and BLS flatfile/Census workbook parsers, pure document preparation, historical revision conflict rejection, targeted invalid CPI repair and provenance marked unverified. |
| inflation-causal-candidate-manual-official-r1.test.mjs | f874adcb5e5c07c9c4e8bc5af72b9ae05abdd45f | Fixture tests for fixed static source URLs, flatfile and compressed workbook parsing, duplicate/short data rejection, preservation of unrelated PPI and historical values, provenance and idempotence. |

## Reuse and authority boundaries
- Candidates: official-release admission, durable attempt-before-effect checkpoint, bounded transient retry, strict provider selectors, streaming response cap, content-addressed archive, staged readback, historical conflict rejection and targeted repair.
- Core bridge requires existing pre-publication lock; environment flag and injected quota function alone do not independently authenticate authority. Known transient failure cooldown is one hour; other failures generally 24 hours, with one-shot exceptions. Processed release pointer requires advanced saved observation, not HTTP success.
- EIA and Fed collectors make network requests and local writes; prior file validation occurs after the provider request. No-op skips saving new raw evidence when observations unchanged. Staged rename is not a multi-writer CAS. Manual module has separate network acquisition and document planning; apiCalls=0 in planner does not imply no network in acquisition. Claimed official source provenance explicitly unverified; no independent download authentication performed.
- Four paired test assets included; selective static review of long modules and test bodies, tests executed 0. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1235; Controller 292; total 1527; MJS 1511/3485 (43.36%); remaining 1974; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch321, next eight unregistered Product MJS.
