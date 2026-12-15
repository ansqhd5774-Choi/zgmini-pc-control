# Batch428 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Three shorter sources reviewed in full; five longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/earnings-bea-manufacturing-profit-r1.mjs | 70e51f7401c892c0a73e33823790013b42236009 | Selected envelope, indicator, history and checkpoint validation, freshness, version conflict and write/readback checks. |
| worker/earnings-companion-c-r4.test.mjs | 57f85ce60e6e988f470bda0e6ba82ddca5f0be10 | Selected fixtures for dynamic registry, zero versus missing, secret field and duplicate rejection, period-specific freshness, version ordering and invalid readback. |
| worker/earnings-risk-four-raw-r1.mjs | fc42e10e101d6d3dc00ed4a239dba210ab45a5d2 | Selected envelope, factor, score parity, period and prior-value validation; freshness, bounded persistence and conflict/readback checks. |
| worker/earnings-risk-provisional-public.mjs | 3aaa82c8212ff8611cd9a9d42823f67bfe1d6ee4 | Selected declarations and predicates for provisional record admission, strict ISO/date parsing, hashed observation identity and duplicate checks. |
| worker/employment-r6-auth-probe.mjs | 3f90ba161aedc432b5a235be269b6a9e81eab9b4 | Header-presence-only diagnostics without returning header values; agent string comparison is not signature verification or proof of authentication. |
| worker/employment-r6-producer.mjs | 3c536a8e824428e02f24e46436f64331d7fab7f3 | Configuration admission, collection/precompute separation, normalized unique changed-series IDs and explicit failure reporting; COMPLETE alone does not certify publication. |
| worker/employment-r6-public-display.mjs | 35a0475eba2a58d57928baff0639a4e52c2c2057 | Selected declarations of stored public-display reader, date predicate and validation entry point; detailed validation and runtime behavior not certified. |
| worker/fmp-runtime-probe.mjs | 8821d74e39a21b47cf9e8f4b670b5318f5c79306 | Bounded endpoint list, timeout cleanup and classification of key rejection, subscription restriction, schema and transport errors; no live endpoint or entitlement validation performed. |

## Reuse and authority boundaries
- Candidates: version-bound storage/readback, freshness and missing-value validation, score parity, provisional observation admission, header-presence diagnostics, changed-series tracking and provider response classification.
- Header presence is not verified authentication. FMP classification is not confirmed subscription entitlement. Existing source rights, credentials, provider usage limits, employment collection ownership, market methodologies and publication authority remain unchanged.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified. No operational execution authorization.

## Inventory
- Product 2099; Controller 292; total 2391; MJS 2375/3485 (68.15%); remaining 1110; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch429, next eight unregistered Product MJS.
