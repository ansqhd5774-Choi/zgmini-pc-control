# #6678 API optimization — current scope and completion criteria

Parent: #6390. Tracking: #6678. Diagnostic PR: #6687. Existing rollout: #6714.
2026-12-11 KST. Provisional stage estimate 94% (unchanged; not measured savings).

## Current state
- Recovery Worker, Maintenance Agent and Independent Controller GraphQL rollout previously recorded complete.
- #6706 detail-read fix merged; #6710 exact 19-to-19 approval merged at c325f81c4a079a2b6316e5f702a50fb7a37bd1ed.
- #6714 request 63900000-6706-4cde-8fab-202612110016, target e23fd821ca9a1389ff7e8d77b44091bdd74e359d. Owner progress receipt #issuecomment-7592189757: REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED; installation and postcheck not yet verified.
- #6687 diagnostic source 18c8e879eb167ede37bbfef38323711bfbce1f4b: four CI workflows passed (48587855641, 48587855611, 48587855976, 48587855637). Prior 258/258 inventory matched admission-relevant fields; 12 strict login differences were verified as GitHub Actions Bot display differences, zero owner candidates. Strict parity remains false; revised full diagnostic live result pending.
- Existing source review: tools/runner-watchdog.mjs installed recovery discovery and tools/independent-cas-watchdog-runtime.mjs CAS readers still use REST identity and inventory reads. Existing Controller GraphQL implementation is the reuse candidate, subject to each lane's own contract.

## Remaining existing work only
1. Recover #6714 terminal receipt, installed bytes and health verification; no duplicate request.
2. Run existing #6687 bounded owner diagnostic and verify strict/admission parity separately.
3. Convert Independent CAS and Installed Recovery discovery using verified GraphQL contracts, retaining complete inventory, exact identity, per-effect authorization, manifest/PID/CAS checks, existing cadence and lane-local error isolation.
4. Existing regression and approved rollout verification, then measure actual REST and GraphQL consumption by component and aggregate.

## Final objective and acceptance
Target at least 70% actual REST consumption reduction versus comparable baseline, not a static estimate. Preserve operation speed, authorization, protection and independent work availability; verify API-limit failure handling and result delivery. 11 avoided detail GETs/poll at 15s cadence implies conditional 2640/hour, not metered savings. No historical #6654/#6661 replay or receipt modification. No global gate or bot authorization. Existing source/installation evidence and actual measurements required before final completion.

This document records existing scope only; it grants no operational approval and adds no runtime work, workflow or installation request.
