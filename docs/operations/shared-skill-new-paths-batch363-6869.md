# Batch363 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer files.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| employment-r6-state-claims-index-r1.test.mjs | 98b0a39eab90dc55dfb9638fc9a28e7390428ad3 | Exact 51-region coverage, strict calendar-aligned 52-week windows, source hash ordering, null and zero-denominator guards. |
| employment-r6-web-route-contract.test.mjs | 773efbdc965395165d69b7a30a20b6f089e701aa | Stored 29-ID display shape, status consistency, single-key reader and missing/future/expired response distinctions. |
| er1-monthly-d1-readback.test.mjs | d4cd06bd9b90c94555777e771e1d753a6222a2fd | Monthly key validation, exact body-hash/timestamp equality, newer remote preservation and bounded readback evidence; selective review. |
| etf-market-fear-greed-gf-r1.test.mjs | 57703d2b93572321dcea079fe3567309dccf60a6 | Fixed aggregation weights/rounding/bounds, 753 input sessions and 250 output points, independent market revisions and missing-credit refusal; selective review. |
| fear-greed-detail-parity-r1.test.mjs | 718881dea40aff784978281aaf2f6e564630505e | Scoped country navigation and layout, single heading, data-backed component explanations and shared Korea card contract. |
| fear-greed-education-browser-r4.mjs | c9cd129744b3558408d89b9931744010adaf453c | Mocked preview browser checks, computed text contrast including hover intent, route CSS request isolation and overflow assertions; selective review. |
| fear-greed-education-ui.test.mjs | a431ed081e91dc0fde7c4855149dbf53730912d7 | Detail-only education opt-in, data-driven overview, responsive card layout and scoped heading/SEO copy. |
| fear-greed-guide-entry.test.mjs | b78e75eb72decc95ef8d83d388d85c18439fe366 | Cross-page guide entry links, three-step guide structure, shared palette equality and duplicate navigation suppression. |

## Reuse and authority boundaries
- Candidates: strict calendar-window completeness, null/zero denominator distinction, stored-route status validation, exact hash/timestamp readback, preservation of newer remote data, versioned aggregation, route-local stylesheet and navigation/palette parity.
- State breadth fixture uses 51 regions including DC and synthetic observations. Exact weekly date alignment cannot be replaced by positional offsets across missing weeks. Fixture hash labels are not cryptographic raw-lineage proof.
- R6 valid shape and freshness are distinct checks. Monthly readback key scope, timestamps and byte hashes do not authorize publication, rollback or remote overwrite. Bounded evidence retention is not full archive deletion. Longer readback suite selectively reviewed.
- ETF G-F formulas, input/output lengths and market-specific revisions are contract-specific. Synthetic sessions do not demonstrate genuine PIT availability, real provider entitlement or predictive validity. No publication permission inferred. Longer suite selectively reviewed.
- Browser script inspected selectively, not run. Mock routes and contrast calculation intent do not certify rendered contrast, hover behavior, layout or accessibility. Preview URL override and disabled sandbox are not adopted as generic defaults.
- Guide and education assertions are historical source checks, not actual navigation, current content approval or investment recommendations. No UI changes or global skill promotion.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access or operational changes.

## Inventory
- Product 1579; Controller 292; total 1871; MJS 1855/3485 (53.23%); remaining 1630; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch364, next eight unregistered Product MJS.
