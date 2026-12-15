# Batch342 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under scripts/research | Blob SHA | Static classification |
|---|---|---|
| ionq-fundamental-history.mjs | de34af79937dc63d2216ab654c52ec385aed7c71 | As-of financial history, latest filing selection and same-date conflict marking, prior anchor verification, aligned derived metrics. |
| ionq-fundamental-missing.mjs | 806cb87eb8507df85f81b510aeeba579f04e233c | Targeted missing-input reconciliation using exact original filing and later-value consistency; preserves explicit missing reasons. |
| ionq-stored-data.mjs | a6347f0d43b80a9fa48f0a0bd50605a10ef5f6f8 | Issuer-scoped retained price/receipt/submission/facts join, unit/tag aliases and as-of filtering. |
| ionq-supplemental-contract.mjs | 4600d5dd54fe6290743b2b1774aae90164aae63f | Bounded canonical series projection and dry-run snapshot planning with newer/same-anchor/history regression preservation. |
| ionq-supplemental-dynamic-check.mjs | eb37c585bf57286db19101607241c69e982d4a28 | Retained-source comparison, strict roundtrip and adversarial mutation checks for reader contract. |
| ionq-supplemental-integration.mjs | 19d2ab4c13278ae31eb98c41d8657080ef472dfb | Pure canonical supporting-input merge, same-filing arithmetic and exact comparison against retained derived/missing evidence. |
| ionq-supplemental-publication-check.mjs | d88402973c1ac14b46c275b563b5ea33916fc469 | In-memory D1/ledger fault fixtures exercising production effect function: CAS, lost response/readback, no replay, source changes and reader. |
| ionq-ttm-candidates.mjs | 9d18aa7b66d9bc9ac7336902ee966ed126d50e61 | Canonical history adapter reusing shared TTM arithmetic; strips point-level source details in returned candidate. |

## Reuse and authority boundaries
- Candidates: temporal filing admission, exact-period/source matching, explicit missing/conflict states, dry-run CAS planning, canonical merge, negative mutation fixtures, lost-response reconciliation and shared calculation adapters.
- History and missing-input research use issuer-specific calendar, tag, unit and safe-integer restrictions. Latest same-day conflicts stay missing; deduplication of existing history groups by Map may collapse overlapping records. Matching accession/form/date does not authenticate external evidence. Missing-input code iterates actual missing entries, not a fixed six-count assertion.
- Stored-data receipt/hash consistency covers projection bytes, not independent raw-file or listing verification. Simple lstat/read is not descriptor-stable or ancestor-contained; per-file bounds do not establish total memory limits. Multiple tag aliases remain separate observations, not reconciled accounting totals.
- Supplemental projection enforces bounded series and exact latest anchor but dry-run planner relies on caller-authenticated canonical candidate and remote preimage. Series equality alone does not establish same anchor/vintage. No remote write from planner.
- Integration recomputes derived fields with same-period and same-filing sources and compares retained evidence; candidate validity is not publication authority. Keep issuer-specific constraints, explicit nulls and nonpositive denominator rejection.
- Dynamic verifier describes strict parser negative checks; it was not invoked. Publication-check calls actual effect function with in-memory adapters only as designed; fixture behavior is not real D1 or ledger evidence. The hard-coded later filing in update fixture makes its valid date range dependent on prior as-of. No tests executed.
- TTM adapter reuses shared arithmetic, not a separate engine; stripped sources mean output alone is insufficient for complete provenance.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1411; Controller 292; total 1703; MJS 1687/3485 (48.41%); remaining 1798; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch343, next eight unregistered Product MJS.
