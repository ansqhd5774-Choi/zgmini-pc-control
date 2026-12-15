# Batch365 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer schedule suite.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| fomc-schedule-dropdown.test.mjs | 9559956ef60fabd083bf124037eaea96593593a6 | Calendar event filtering, chronological order, distinct estimated/verified timing, Eastern/KST DST conversion and scoped countdown layout; selective review. |
| fred-api-terms-1351.test.mjs | bfa464afcf70bc7ce96fdd1b5221c3c1e04164d0 | Non-endorsement statement, terms-link presence and distinction between attribution and redistribution rights. |
| functional-connection-display.test.mjs | a70e002a16cb9d38ee9284221aa56d2307c24fb3 | Balanced functional counts, freshness and privacy rejection, distinct partial/unknown status, no transport-cohort substitution. |
| functional-paid-download-anchor.test.mjs | 9e1fe4f5fb1966d3773b643a33e510a1c3e48c87 | Consumed raw anchor validation, receipt status/hash/date consistency, exact CAS write count and expiry refusal. |
| functional-provider-production-ui-readonly.mjs | ebe8de066ec6ff9d4e8f2d8b3bbd3dd9200f9c5f | Live production browser test source, response-to-popup parity, pointer/touch/escape behavior, viewport containment and evidence capture. |
| fund-flow-index-prospective-r1.test.mjs | 70431f952d9056942febace328b3d4f943dd0d53 | Release versus observation date extraction, matured forward-return eligibility, missing release handling without ledger mutation and research-only boundary. |
| fund-flow-prospective-source-metadata.test.mjs | bce468a1b8b4ddcd9595d42e8d3b9a905c7b3eee | Stored source metadata propagation, explicit job selection separate from scheduled cadence and subprocess syntax-check fixture. |
| fund-flow-r3-index-shadow.test.mjs | 7351fb4af911ed40c52c3b995d478adbbf67ade2 | Single-factor empirical percentile, release-availability dating, expanding raw-series transform and shadow-only backtest constraints. |

## Reuse and authority boundaries
- Candidates: chronological schedule filtering and timing provenance, disclosure regression checks, balanced health-state accounting, fail-closed receipt validation, response-to-display parity, forward-return maturity and immutable research-ledger handling.
- FOMC and earnings dates, market-cap thresholds, presentation sizes and estimate labels are historical contract fixtures, not verified current events or universal rules. Longer schedule suite reviewed selectively; unread assertions not certified.
- FRED source-string checks do not establish current legal compliance, acceptance or redistribution permission. Attribution alone is insufficient; provider-specific rights and current terms require separate verification.
- Functional health is not transport reachability or score publication freshness. Preserve partial and unknown, exact cohort scope, aggregate validation and private-field exclusion. Paid consumed-anchor validity is not proof of newest market data, supplier entitlement or actual CAS success; mocked hashes/receipts are not operational authority.
- Production UI script is materially different from a mocked preview: it would perform real production GET, browser interactions and local artifact writes if run. Inspected source only; no browser, network probe, screenshot or artifact execution. Do not treat its PASS strings as observed evidence.
- Fund-flow release date, observation date and forward signal date remain distinct. Mature returns do not prove predictive performance, and current-vintage input does not independently establish PIT. Single-factor shadow and raw extension are version-specific and not production promotion candidates. Explicit manual collection and syntax-check fixtures do not authorize execution; no subprocess or provider call.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1595; Controller 292; total 1887; MJS 1871/3485 (53.69%); remaining 1614; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch366, next eight unregistered Product MJS.
