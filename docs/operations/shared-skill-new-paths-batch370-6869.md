# Batch370 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. One longer file selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| inflation-r2-risk-content-r43.test.mjs | a3d013cbb846d005eb576cc48d0b51da3b43dfef | Exact seven model axes, sixteen stored features, finite range, separate economic price model and scoped explanation. |
| inflation-r2-stored-r1.test.mjs | 47480e202c625aafdfd07f82ec812542267e871c | Equal seven-axis aggregation, strict missing propagation without partial score. |
| inflation-research-inline-ui-r1.test.mjs | d8d902999cb104492013f07777047bcc42a5f365 | Separate 19 research rows from scoring inputs; desktop/mobile parity, source period precision, judgement independent of score. |
| inflation-research-table-rows.test.mjs | 22e902bbbefcbb8951864e4571fc78d176a62e9f | Schema/series validation, null versus zero, unique non-scoring criteria, history bounds, observed-period labels and storage provenance. |
| inflation-score-comparisons-r1.test.mjs | 5cb6a7c5fae633f3e9889bec465df69a7440a2ed | Calendar anchors with month-end/leap clamping, stored ready-only deltas, five-cell layout and scoped typography. |
| inflation30-inputs-v1.test.mjs | ec3fb77b29463a8be3100735317a71d010962812 | Fixed 30 weights, strict month alignment, insufficient history/duplicate/future rejection, explicit aligned dependency; stored-only bridge and backcast test names; selective review. |
| investment-notice-design-r1.test.mjs | f1bdce399d14123c4097f35f77277747f16e5451 | Canonical metadata, responsive notice, score/risk/probability distinctions and guidance links. |
| ionq-filing-candidate.test.mjs | 2a90b580044e3985244c03759934f48d1c53299c | Issuer/accession/as-of/duration/unit-sensitive fixture, distinct balance and cover dates, conflicting duplicates rejected, publication disallowed. |

## Reuse and authority boundaries
- Candidates: strict missing propagation, explicit model identity, schema and series guards, zero/null distinction, calendar anchor clamping, stored-ready deltas, exact period/issuer/accession matching, conflict rejection and publication gating.
- Seven-axis risk, four-element economic model, 19 research observations and 30-input model are distinct contracts. No reweighting or score fabrication; raw research judgement does not imply scoring authority. Observation period and source storage timestamps must remain distinct. Fixture values and filing candidate assertions are not verified current financial facts. Publication remains disallowed in the fixture.
- The longer 30-input suite was selectively reviewed; unread test bodies are not certified. Static source assertions do not demonstrate runtime rendering or compliance. No investment recommendation or methodology changes.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1635; Controller 292; total 1927; MJS 1911/3485 (54.84%); remaining 1574; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch371, next eight unregistered Product MJS.
