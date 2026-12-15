# Batch395 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Full test source read; dependencies not independently inspected.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| nyfed-optional-month-1980.test.mjs | 16db89d5436d220885b13a5a8ed4f3ea2e472041 | Optional next-month absence only, exact official redirect validation, source-specific recovery preserving other source clocks. |
| outbreak-beginner-approved-r53.test.mjs | 0afe96c400d7d8c19c359fbd3ed0f3db8546fd6d | Stored-only 14-day observations, missing-day nonfabrication, score semantics and scope-preserving UI source assertions. |
| outbreak-beginner-iran-r54.test.mjs | 74ea4f6d90f05e614bac0e0d5f10531f5c100423 | Provisional history and dashed carried segments, gap suppression, evidence disclosure and scoped layout assertions. |
| outbreak-browser-translation-r1.test.mjs | 7d5f8ebad524bdee96c36830d6fb5e47e0a43044 | Language detection, UTF-8 byte-bounded splitting, credential omission, cache and daily quota guard, failure fallback. |
| outbreak-change.test.mjs | 215297396a87f21f45e10abf89a614daf88b25a5 | Displayed precision versus direction, missing/zero separation, static React markup and expiring arrow regression. |
| outbreak-compact-workspace-r52.test.mjs | 70fc528db0ba61a05f6f2e2fc95309752096931e | Responsive scoped layout, stored score/unit preservation, accessible disclosure and no global style spillover. |
| outbreak-iran-parity-r55.test.mjs | 29d5ef24e83c43383c5f05bded0fb2bdd6a227f6 | Cross-view class/layout parity without changing source values, provisional timeline or unrelated pages. |
| outbreak-news-metadata-r41-analysis-contract-r1.test.mjs | 0340561cf642e68c4be1b9c33064f254f6041146 | Separate provisional analysis API, article identity and evidence matching, pending visibility, existing translation/pagination preservation. |

## Reuse and authority boundaries
- Candidates: source-specific recovery, exact redirect validation, gap-aware display, byte-bounded splitting, quota/cache guards, precision-aware delta rendering, scoped UI parity, evidence-linked analysis identity.
- Provider quotas, dates, score bands and page CSS are dedicated references rather than global defaults. Regex source assertions are not browser behavior proof; dynamic transpilation harness requires separate review. Provisional analysis is not factual or scoring authority. No provider calls, browser execution, tests, PC changes or skill promotion.

## Inventory
- Product 1835; Controller 292; total 2127; MJS 2111/3485 (60.57%); remaining 1374; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch396, next eight unregistered Product MJS.
