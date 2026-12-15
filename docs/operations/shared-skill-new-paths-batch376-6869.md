# Batch376 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer files selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| iran-reference-flow-r2.test.mjs | 08ece51a76ee2ad9c3640dc20e6f23a70c6ec37a | Stage-specific classification, strict source/date guards, deterministic deduplication, read-only receipt replay and hash verification. |
| iran-reference-public.test.mjs | 9a0c82dc49e303481c93a1960d8e8e6de9f37148 | Stored reference payload validation, collection freshness distinct from publication, last-valid preservation on collection failure. |
| iran-reviewed-flow.test.mjs | 6ca7d264e4475b320c94f24436826629ae89b9c1 | Reviewed checkpoint hash and domain rule validation, unknown incident date preserved, duplicate handling and backward compatibility. |
| iran-score-news-input-r1.test.mjs | 571e1ec94f87f291ea97ea06ea95e66f628bd06e | Original metadata receipt intake, dry-run and first-observation preservation, historical/revised URL hold; freshness and atomicity test names; selective review. |
| k1-shared-shell.test.mjs | 8ef0aa6c0cf82992c5949898752c7166e4d323a7 | Opt-in shared presentation shell, scoped responsive styles, accessibility/reduced-motion assertions, market-specific baseline and adapter isolation. |
| k2-korea-data-wiring.test.mjs | ebbd75a0b1241230793973b4d8490734084a09f4 | Independent market model/version, history semantics and explicit null gaps; cancellation/watchdog/stale-response test names; selective review. |
| kfg-rev7-canary.test.mjs | bcd9268ed5f3eb940786e1dfb22ec50215aa2bdb | Authentication and operator checks before effects, configuration and request bounds, temporary non-production result and denial redaction. |
| kfg-v2-canary.test.mjs | 75f1de01b328b5e7272e0a4af86f335f13905b51 | Exact normalized identity, fail-closed missing configuration, method and request cap validation, no identity or secret-contract leakage. |

## Reuse and authority boundaries
- Candidates: deterministic receipt replay, integrity hashes, freshness separation, fail-closed authentication before effects, bounded requests, denial redaction, opt-in shared UI and independent data adapters.
- Historical input contracts do not authorize renewed intake or private-source admission. Synthetic reports are not independently verified events; domain weights and rules are not global defaults. Reconstructed current-vintage history is not verified point-in-time history. Canary fixtures do not authorize invocation, production promotion or configuration changes; no actual credentials inspected or copied.
- Two longer suites selectively reviewed; unread bodies not certified. Test names alone do not establish atomicity, cancellation, watchdog recovery or stale-response behavior. Static UI assertions do not establish rendered accessibility.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1683; Controller 292; total 1975; MJS 1959/3485 (56.21%); remaining 1526; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch377, next eight unregistered Product MJS.
