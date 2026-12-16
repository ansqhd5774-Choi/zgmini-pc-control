# #6869 Batch587 — final API TS contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B581–586 cumulative 45 distinct API paths reconciled against tree. All 12 remaining bodies retrieved, fixed SHA matches 12/12; returned bodies reviewed. No overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/outbreak-news/iran/route.ts | e7c85c0953ef2f45e7af21563cd749d9165fc8f1 | stored news reader; PC collection separate |
| app/api/rate-sentiment/route.ts | ced8c40bb8853be83d91545b8904b703ca886fef | App Router compatibility adapter to existing stored reader |
| app/api/recession-detail/route.ts | e700155b77b56bfa0d8136c8006d3417afce91ec | fixed stored projection reader |
| app/api/release-calendar/route.ts | a927f737c45c864d5141cd327bf3e58c28af2b8d | stored calendar with PENDING fallback and cache headers |
| app/api/score-arrow-state/route.ts | 46f922fac70e41011e4492309011899032b0dab7 | fixed stored score-arrow reader |
| app/api/sector-fear-greed/route.ts | f49a2740409c1419f352e774df27e1a0ab99eccb | fixed sector reader delegation |
| app/api/session/route.ts | b6987782bf48c2a53a8d0924276947c293be37a0 | authenticated user display projection; personal fields, not generic public response |
| app/api/stagflation-risk-detail/route.ts | 6a82e2bee5e0d7b6bcf2b34c6949c12d7039067e | separate approved stored projection reader |
| app/api/stagflation-risk-provisional/route.ts | d75c6b3c602e6d18157b40a773aff66ab1b806ac | distinct latest/provisional reader |
| app/api/supply-shock-detail/route.ts | f8eeff51bcf0be01a34786ebf4c06271fafc727c | fixed stored projection reader |
| app/api/theme-configured/route.ts | 7d5583395ad8b54b233c00c061bac9e8e2a125d4 | independent derived-score reader, explicit core/legacy DB selection |
| app/api/theme-fear-greed/route.ts | 61a85009f6ee701630bee1d52f9853d7ce7405d7 | paid and ETF stored-reader selection, publication-base query branch; retain domain and provenance contracts |

Reuse candidates: fixed projection adapters, compatibility routing to existing reader, explicit data-source status and binding selection. Review candidates: distinguish calendar read failure from genuine pending state when contract requires, verify private session response cache controls across middleware/platform, verify paid/ETF fallback lineage and publication-base semantics before generalizing. No claim that route names/comments alone establish read-only runtime effects. No endpoint calls, personal data retrieval, DB changes, deployment, test execution or operating changes. No confirmed runtime incident.

API TS evidence 57/57; all TS evidence 111/111. Expanded fixed-scope evidence 3685/3914 (94.15%), remaining 229 (TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B588: nine SQL migrations as reference contracts (no execution), then TSX shared component candidates and six-workstream design reconciliation. Overall project completion not certified.
