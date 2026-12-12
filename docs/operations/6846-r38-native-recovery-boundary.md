# #6846 R9-09 — R38 Native recovery boundary (2026-12-12)
Status: DESIGN HOLD; no operational authorization or deployment.

## Verified findings
- R9-04 installed R20/R22 and Native E1-R5 prospective use the same manual-input/e1-r5/incoming/companyfacts directory. R9-05 observed 500 regular JSON files, 1,927,313,052 bytes, latest mtime 2026-12-10T22:27:36Z; 109 updated within 30 days. Metadata is not validation of current filing content or universe coverage.
- R20/R22 use legacy source equality; R21 checks report work/config source; R31 checks legacy HEAD/config and actual R21 provenance; R38 pins legacy source and R31/R33 file hashes. R33 orchestrates actual observations and publication. Preserve E1-R4 methodology, R21 two-record hash chain and R31 append/readback contract. Distinct from #2258 E1-R5.
- Product Native 0e615883bf37482dff89dd715b98516e4c00b8a5 local-cycle (blob b2f41f179a02b84219e35ff8cdc749181d92d1f8) invokes official E1-R5 refresh and prospective work under Core lock. R9-04 selected 2e67bd360373c0ca284a127583a17393b422bec9 local-cycle SHA256 3e85c94772bd77798a687b7097dcb2ed7fb462c3078cf6d2c1092adb75fd738b, R23 hook absent. After official refresh is a candidate integration point, not an approved insertion.
- Native core-release-native.mjs at 0e615883: readCoreConfig checks fixed config, enabled/PC, local-cycle.lock, processPin, manifest/root/Node/config identity. processPin initial validation uses WMI owner PID/creation, parent ancestry, fixed command and launcher origin; cached validation still checks owner PID. assertPinnedD1Bindings calls readCoreConfig. Core finally unlinks lock. Detached work after owner exit cannot assume this contract remains valid. Never synthesize lock, source, environment authority or observedAt.
- Controller core-source-context blob 8b98ad6db7d6348524c7326b7fdaeb7c108da058 and core-native-readonly blob 0f85f2d68b89815c543db1c5dcea463973dc7151 provide read-only evidence, not publication authorization. Selected versus running source distinction is essential.

## Decision
Reject blind repin, legacy config mutation, re-enabling obsolete R23 without its dependent contracts, and broadening global Core lock or source verification. Synchronous heavy R20 processing in Core is not accepted without measured performance and scope review. A detached successor requires its own explicitly approved execution provenance and publication authorization covering lifetime beyond parent exit; this is a feature-specific multi-module recovery, not a routine one-file repair. Existing Native A/B only covers approved release-relative files; installed external R20/21/22/31/33/38 files require a separate exact transition authorization if modified. Do not assume the old external path may be removed. Archive retirement remains independently held under R5-13.

## Resume criteria
1. Decide feature owner/scope for R38 Native successor, preserving #2258 boundaries. Confirm whether actual provisional public service is still required; current dashboard consumer exists, so do not silently retire it.
2. Compare approved synchronous metadata-only change check and independent observation/publication execution; measure isolated performance before selecting any Core integration. No additional SEC collector or forced production 1.93GB scan.
3. Implement feature-specific source authority with actual execution lineage, existing protected data bindings, exact file allowlist and legacy/native transition behavior. No new global gates.
4. Tests: stale/forged proof denied; selected/active mismatch handled; parent exit denied under current authority; no duplicate R33/R38; no-op unchanged source; existing R21 hash chain unchanged; real new observation only; scoped publication and unknown-write readback; no effect on Core/Korea/CNN or #2258.
5. Only after exact effect approval, isolated tests and measured performance, install and verify naturally scheduled observation/public API readback.

## Current closure
R8 SEC diagnostic and dispatcher fixes installed, exact bytes verified; natural earnings execution and optional-404 proof pending. Overall disposition 3/5, no additional operational change in R9. Avoid repeating completed research or reporting design milestones as repairs.
