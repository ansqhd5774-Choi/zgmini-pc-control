# Batch423 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Two shorter sources reviewed in full; six longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/cnn-verified-checks-r9/verified-checks-r9.mjs | 19af8302cabf4a1f80a0c36ea81557f81873f61b | Validated observation/check timestamp and score admission, daily sample merge, bounded publication and local identity checks. |
| tools/market-calendar-r43/R43_ANNUAL_INPUT_PREPARE.mjs | c17d8836a53c32b3ee59b0ebd7ea38cb25af30e3 | CLI argument and roster admission, PC directory checks, write-once atomic output and offline input preparation. |
| tools/market-calendar-r43/R43_ANNUAL_OFFLINE_INPUT.mjs | dc7a303716f3b302d2b40c9364c6c95280aa5c4e | Reviewed universe, daily snapshot and ticker validation, duplicate rejection and stored annual input preparation. |
| tools/market-calendar-r43/R43_ANNUAL_PARQUET_OPTIONAL.mjs | 9ef9dba35dbda82da2c26b41db0f63ad9b8114f8 | Optional offline Parquet decoding, codec failure classification, dated filename and manifest hash field checks. |
| tools/market-calendar-r43/R43_MANUAL_RUN.mjs | 63aa5712d5d75ba4f8d1b9f31520c7c5c723a7e2 | Manual CLI parsing, bounded private JSON input and configuration/source preflight before publication. |
| tools/market-calendar-r43/R43_PC_MANUAL_PUBLISH.mjs | a5dcbc4ccc793971ccc5944d4b903508609a6b15 | Reviewed sessions and universe admission, precomputed evidence, snapshot validation and deployed reader verification. |
| tools/market-calendar-r59/market-calendar-fhs-r3-public.mjs | 793ea5e5d44c39d9db81eb70213e352386c4da73 | Strict public projection allowlist, provisional status preservation, record count and grade cap checks, duplicate rejection. |
| tools/market-calendar-r59/market-calendar-fhs-r3-public.test.mjs | 3e33c7f97b847bae420a6bd6995a60e1276137dc | Fixture assertions for minimal public projection, empty/duplicate/tampered input rejection and grade distribution preservation. |

## Reuse and authority boundaries
- Candidates: observation identity validation, write-once atomic preparation, offline input validation, manifest and codec checks, bounded manual preflight, evidence-bound reader verification, minimal public projection and negative-case fixtures.
- Dedicated market calendars, financial grades, roster and source rights, provisional status, publication authorization and operational effects remain unchanged. Reuse candidates are not approved executable skills. No tests executed, provider calls, browser execution, local writes, database writes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2059; Controller 292; total 2351; MJS 2335/3485 (67.00%); remaining 1150; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch424, next eight unregistered Product MJS.
