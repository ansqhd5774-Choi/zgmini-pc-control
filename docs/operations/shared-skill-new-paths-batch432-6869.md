# Batch432 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Two shorter sources reviewed in full; six longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/korea-market-daily.mjs | ace7ec9e87d07b5701ab52e60ec788ce44b7b5c9 | Forward-only daily update, lease acquisition/finally release, existing date skip and partial result reporting; outer request counter is not proof of a hard per-request cap. |
| worker/korea-market-v2.mjs | f941780935938d69efc13f7e924814a4d178007e | Selected calendar-date and numeric admission, snapshot standardization, breadth and provider response schema declarations. |
| worker/korea-research-v2.mjs | e28173f3512c4b7ae516678deeb314b61d45692f | Selected time-series grouping, rolling percentile/extrema, weighted averages and readiness declarations; dedicated formula remains unchanged. |
| worker/korea-rev7-backfill.mjs | 8cf198c4a92edf8952f1bf518f2e6f519c902c10 | Selected historical candidate-date and run-configuration validation declarations; actual execution bounds not independently certified. |
| worker/korea-rev7-d1.mjs | 11a39694fa5ea97bce2bd58945652814e34b95d0 | Selected stored snapshot validation entry point and date predicate; storage and locking behavior not certified. |
| worker/korea-rev7-engine.mjs | 89c9aac25f752b4fc50e32c06afd858382254fde | Selected market and daily series normalization, explicit duplicate daily date rejection and calculation entry points. |
| worker/korea-rev7-external-scheduler.mjs | edff37ce626453c43a3e6794f3eb1d62b35c6fc8 | POST admission, length-checked timing-safe bearer comparison, response budget with RUNNING/202 distinction and timer cleanup; runtime authorization not certified. |
| worker/korea-rev7-provider.mjs | 0a68d843d4c6fab9e700ce2b906766a4eb1954e4 | Selected bounded response reads, timeout and provider schema checks, exact observation identity and minimum row admission. |

## Reuse and authority boundaries
- Candidates: forward-only update patterns, lease cleanup, date and number admission, normalized time series, duplicate rejection, bounded response reading, credential comparison and truthful RUNNING status.
- Existing Korean market methodology, provider rights, collection ownership, scheduler credentials, execution and storage/publication authority remain unchanged. An outer request counter is not proof of a hard per-request cap. Security, lock, resource limits and delegated implementation effectiveness require independent verification.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2131; Controller 292; total 2423; MJS 2407/3485 (69.07%); remaining 1078; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch433, next eight unregistered Product MJS.
