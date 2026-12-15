# Batch364 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| fear-greed-investor-search-intent.test.mjs | 770ee99938ccacb00120c1f701c6b2bbf2e74543 | Market-specific metadata and guide assertions, source/vintage disclosure, bounded heading hierarchy and no unsupported real-time claim. |
| fear-greed-r2-desktop-data.test.mjs | fedee78d5d23c1b4e77b20ea1f9be7bf2167c4ae | Existing component map reuse, raw/score/time separation, missing-state flags, private weight exclusion and scoped responsive source checks. |
| fear-greed-r3-bottom-parity.test.mjs | 4133b53e23d497097876291f8270b140dfb6fe6d | Scoped shared investor-note wrapper, responsive reading-card layout and semantic comparison table assertions. |
| fear-greed-shared-header-r4.test.mjs | a4d2ad497da25386d6337367e88a26458f9858f3 | Single shared header, required navigation links, existing market panel and canonical metadata preservation. |
| fear-greed-state-color.test.mjs | 879e2061ada7e7006eb918bd7c7158ab459cb725 | Explicit supplied-state palette mapping with neutral fallback for missing or unavailable state. |
| fixtures/phase2c-input.mjs | 2a0b3b3c8b50f804513c56c373990048f6b540b2 | Deterministic synthetic dated input factory and legacy-result field projection; helper, not independent test suite. |
| fmp-runtime-probe.test.mjs | b2e3d0e31c1fd616221ca36c2e404e1cc87fc0e9 | Mocked missing-secret fail-closed behavior, bounded request accounting, key acceptance versus plan restriction, secret redaction and route binding. |
| fomc-countdown.test.mjs | 6f07849c73820af223614b740abb3a99e1e496b1 | Eastern/KST DST conversion, absolute-time countdown, subsecond rounding, zero hold, next-event transition and invalid-time refusal. |

## Reuse and authority boundaries
- Candidates: source-specific disclosure, shared component/data reuse, semantic table checks, scoped styling, explicit missing-state mapping, deterministic fixture factory, bounded request accounting and absolute-clock countdown.
- UI assertions do not establish actual layout, accessibility, deployed metadata or runtime absence of fetches through dependencies. Market-specific raw fields and private weights must remain separate; neutral fallback color does not imply a verified neutral score.
- Phase2c data are entirely synthetic, not financial observations or PIT evidence. Legacy field projection is version-specific. Helper path counts once, not as an independent tested skill.
- FMP probe uses mocked responses and dummy credentials. Three requests is the tested contract, not universal budget or authorization. Key acceptance does not imply subscription entitlement. No actual secrets accessed, requests sent or internal endpoint invoked.
- FOMC dates are historical fixture schedule entries, not a verified current calendar. DST and countdown tests do not establish actual release results; arrival at zero is not evidence of announcement. No schedule updated.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1587; Controller 292; total 1879; MJS 1863/3485 (53.46%); remaining 1622; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch365, next eight unregistered Product MJS.
