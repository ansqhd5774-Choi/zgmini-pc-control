# Batch406 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer suites selectively reviewed; three shorter sources reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| r4-unbounded-market-trend-valid-date-28.test.mjs | 729776d8a3c7f31284055c55b378fa47ac0fd041 | Strict calendar and timezone validation even without publication bound; nonmutation and verified zero preservation. |
| r55-local-routing.test.mjs | ce799f9658c3db6348722771c273d344ed7cd36b | Environment-specific canonical routing, local development exception, original visitor scheme precedence and query preservation. |
| rate-consumption-recovery.test.mjs | e4986dd0502db3fced84eb2940b3f92a6e0c3c64 | Exact calendar freshness boundary and requested vintage selection from CSV or ZIP, rejecting absent vintage. |
| rate-r2-provider.test.mjs | 20261475558b89b270b3d4883e4140a5909ae263 | Official source isolation, exact series parsing, partial failure preservation and no implicit shared-source substitution. |
| rate-r2.test.mjs | 8bc88bfa72ba72eff58eec1d8708d9d42e1773c0 | Versioned equal-weight complete-axis contract, expanding percentile warmup, stale rejection and display-range semantics. |
| rate-r3.test.mjs | a027fff73a92ea7517ec66b5ae43c732650acbc0 | Versioned weighted score reconciliation, complete-axis history, spread display and strict numeric/freshness admission. |
| rate-refresh-priority.test.mjs | c9ba6395cdb741c0fc36e7aa147f1614f15b6471 | Overdue-job starvation prevention, bootstrap, inclusive cooldown and active lease/future timestamp denial. |
| rate-sentiment-publication.test.mjs | 6da931238a4e0bb78b864c3f72a7c7aedef6531d | Bounded public projection, remote readback verification, unchanged publication deduplication, stored-only GET and freshness gate. |

## Reuse and authority boundaries
- Candidates: strict date admission, environment-scoped routing, vintage selection, provider isolation, versioned score contracts, scheduler fairness and readback-verified publication.
- Canonical hosts, trusted proxy assumptions, score weights, observation periods, cooldowns and publication rights remain dedicated contracts. Fixture assertions are not live validation; no new routing, scheduling or publishing authorization. No live API, PC/database access, browser, credentials or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1923; Controller 292; total 2215; MJS 2199/3485 (63.10%); remaining 1286; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch407, next eight unregistered Product MJS.
