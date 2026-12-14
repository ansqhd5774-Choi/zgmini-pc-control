# #6869 Shared skill survey — Batch235

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch234 commit: `0d58b7e7f9dfe40861daec78453db333a8ec690b`.
- Previous Batch234 ledger blob: `9298f6f7751a4893bd96376dc13e4250b5f511ff`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,111 / 3,485 = 31.88%, Controller 292 / Product 819.
- Eight complete Product test-contract files were reviewed in full. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and matched pinned recursive tree Blob SHA values 8/8.
- Static source/test-contract review only. No tests/scripts, live SEO requests, release-calendar refreshes, browser runs, CI workflows, builds, provider/API/database calls, PC access, production changes, installation, publication, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch234 ledger and confirmed Blob SHA `9298f6f7751a4893bd96376dc13e4250b5f511ff`.
- Confirmed dedicated control branch HEAD `0d58b7e7f9dfe40861daec78453db333a8ec690b`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline has 124 paths; consolidated index has 183 verified asset versions, 0 UNKNOWN, and 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 237 #6869 issue comments. All eight selected exact paths have zero matches in comment bodies.
- Re-fetched Batch217–234 delta ledgers (18 files). Exact-path matches for all eight selected paths: 0.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comment bodies, and Batch217–234 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/seo-canonical-edge-health-r1.test.mjs` | `e2304dca60e6cc7807c3bcc3bac05ddb8e4bbad4` | 1,260 | Edge redirect inspector accepts permanent 301/308 responses only when the Location header matches the exact HTTPS canonical URL. Existing production SEO workflow runs the canonical www-to-apex check after its main SEO health gate. | Reusable canonical redirect verification. Status alone is insufficient; exact host/path/query destination matters. This is source-level contract evidence, not a live edge response. |
| 2 | `tests/seo-detail-intros-r1.test.mjs` | `452b84d6cec309fbf63a618994ab8a6658ece4ce` | 3,530 | Verifies search-intent introductions across eight detail topics, keeps page data logic separate from copy, checks truthful page-specific sitemap lastmod values, and aligns inflation title/description/H1 with the existing freshness contract. | Reusable content/metadata coherence gate. Intro text must explain actual page data; lastmod must reflect content update evidence and must not be advanced merely because the test is updated. |
| 3 | `tests/seo-earnings-meta-r2.test.mjs` | `f93bc3b18e083274805923013e752bc46f6626a8` | 862 | Ensures earnings-recession metadata is reader-facing and avoids internal methodology/version labels. Separates the composite evaluation anchor from a raw observation date and rejects claims of real-time or actual release-date provenance. | Reusable user-facing metadata honesty rule. Do not expose implementation version names or imply raw observation/release timestamps that the data does not establish. |
| 4 | `tests/seo-guide-release-intent-r2.test.mjs` | `f0c57b3e0270253245946a10d2c513bf32cbc061` | 930 | Release guides label the next official event as the next event known at snapshot verification time, sort the captured events, and require each snapshot event date to be later than the snapshot checkedAt date. | Reusable snapshot-bound freshness semantics. Static schedule snapshots must not be displayed as live freshness or generate inferred countdown copy without current verification. |
| 5 | `tests/seo-production-health-r2.test.mjs` | `7572e206ef23757e39acbde9b1323a8da48ff0a6` | 14,031 | Provides a broad SEO contract inspector for title/description, robots directives, social metadata parity, canonical URL, JSON-LD types, sitemap URL/lastmod coverage, guide Article and inbound links, crawl response headers, and permanent redirects. Workflow checks require push-only, deployment-gated verification and post-health canonical redirects. | Reusable end-to-end evidence schema, but the suite includes source fixtures and local sitemap checks; it is not proof of a current production crawl. Explicitly distinguish local structural evidence from live HTTP/production evidence. |
| 6 | `tests/seo-related-links-r1.test.mjs` | `fdf6acb041d344fc94936349e706c686ba7f5932` | 1,160 | Verifies a planned topic graph for related analysis links and suppresses duplicate page-level related navigation when the shared reading-guide component already owns those links. Limits the shared related links displayed to four. | Reusable internal-link graph and navigation deduplication. Related links should be intentional topic transitions and must not render duplicate navigation blocks. |
| 7 | `tests/market-calendar-banner.test.mjs` | `bf096c0eb29944e11bea8b30f6135a899e2629ba` | 22,836 | Banner derives earnings rows from the reviewed earnings HTML rather than a hardcoded company roster; filters elapsed/low-importance rows; keeps unknown times untimed; rejects stale/unverified snapshots and obsolete star labels; validates curated logo domains; and handles official BEA ICS instants and date-specific issuer presentation-vs-release timing. | Reusable publication/freshness/timing boundary. Presentation time, expected time and official release instant are distinct; issuer call time is not the release clock. Keep unknown, stale or vendor-unverified data explicitly unverified and do not invent a timestamp. |
| 8 | `tests/sector-dashboard-compact-legend-r1.test.mjs` | `dfb8d62120504d7018952621edc49a07f65cd660` | 9,536 | Locks compact sector dashboard/chart dimensions, shows rounded latest stored scores while preserving missing values, dynamically ranks legend entries without changing chart line order, chooses a default top sector only once, preserves manual selection, and checks shared tooltip layout and all five score bands. | Reusable separation of stored observation, chart series order, legend order and user selection. Missing scores stay em-dash; the default selection must never overwrite a manual user choice. |

## Cross-file conclusions and reuse boundaries

1. **Canonical edge behavior is a URL contract, not merely a redirect status.** Verify permanent redirect class and exact canonical destination, and run the edge check after the primary SEO health gate.
2. **Search-intent copy must agree with the actual product.** Page introductions, metadata, H1, JSON-LD and sitemap lastmod should describe the same data and actual content revision.
3. **Metadata must not manufacture provenance.** Internal score/methodology labels and evaluation anchors are not user-facing observations; actual official release times must not be inferred from display sessions or issuer calls.
4. **Release-calendar guides must be snapshot honest.** “Next event” means next relative to the snapshot's recorded verification date, not necessarily next from the current moment.
5. **SEO health should separate static, local and live evidence.** Metadata/JSON-LD/sitemap structure can be checked from source; a production HTTP crawl and deployed redirect still require separate runtime evidence.
6. **Related links are a graph with ownership rules.** Centralize cross-topic navigation, constrain the number of links and avoid duplicate page-level navigation.
7. **Calendar banners must preserve event-time provenance.** Distinguish official release instant, presentation-only time and estimate; unknown timing stays absent, and stale/unverified source evidence cannot be promoted.
8. **Dashboard display order and user intent are independent.** Rank the legend from stored scores without reordering chart series; a one-time default selection must yield to manual user selection.

These contracts are reusable patterns observed in Product test sources. They do not establish current production SEO status, current official release calendars, current issuer event times or live browser rendering.

## Accounting and resume

- Previous cumulative count: **1,111 / 3,485 = 31.88%**, Controller 292 / Product 819.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 237 returned comments: **0**.
- Exact-path overlap with Batch217–234 delta ledgers: **0**.
- New cumulative completed count: **1,119 / 3,485 = 32.11%**.
- New totals: Controller **292** / Product **827**; remaining **2,366**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch235 is static evidence only. No tests/scripts, live SEO/release/browser checks, CI execution, database/provider/API calls, PC access, production change, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch236**. Preserve B75–235 source/ledger pins and exclude every previously indexed or mentioned path.
