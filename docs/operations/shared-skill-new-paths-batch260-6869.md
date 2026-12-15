# Batch260 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B259, Blob SHA `f056a776931ca50b9cfce6befebe578b391dc5bc`; repository+path exact-match exclusion applied before selecting candidates.
- Selected 8 Product `.mjs` paths absent from all 1,039 prior canonical records. Exact-path duplicates: 0.
- Each source was fetched twice from the same pinned Product commit. Blob SHA repeatability: **8/8**; each source SHA matches its pinned tree entry: **8/8**.
- Supporting tests: 7 corresponding test files were fetched and inspected. Direct test file for the SEC CompanyFacts archive adapter was not found in the pinned recursive tree. **No tests executed**.

## Selected assets and evidence

1. `lib/about-intro-bootstrap.mjs` — 소개 dialog 노출·dismiss 정책과 parser-time bootstrap script를 일치시키는 브라우저 초기화 helper
   - Source Blob SHA: `46a435ebb90000f7621f03473712e2ec4bf27963`
   - Supporting test: `tests/about-intro-bootstrap-r6.test.mjs` (Blob SHA `0e02bc66a543e7e46c24350a5336ec0b71b9d831`; inspected, not executed)
   - Classification: browser/UI-specific; storage and DOM side effects remain in caller
2. `lib/cline-development-adapter.mjs` — 승인된 원본 snapshot으로 bounded prompt 구성 및 Cline NDJSON 결과를 검증하는 data-only adapter
   - Source Blob SHA: `a5e3c13a768c1b2cd72e9276273592cdb7dbc308`
   - Supporting test: `tests/cline-development-adapter.test.mjs` (Blob SHA `7c85d2be458d3909c3bd9e8b600248eebfd05814`; inspected, not executed)
   - Classification: ZGMINI/Cline-specific; no process execution or write authority
3. `lib/cline-development-patch-validator.mjs` — approved file allowlist·preimage hash·UTF-8/크기 제한 기반 제안 patch validator
   - Source Blob SHA: `fd603a170fc7dce8743270698c22b574d984dd01`
   - Supporting test: `tests/cline-development-patch-validator.test.mjs` (Blob SHA `ce40af98a607cc594323b138b88a46b6af29d4dc`; inspected, not executed)
   - Classification: potential reusable validation pattern; retain project approval contract
4. `lib/cline-development-request-contract.mjs` — 요청/승인 spec exact-field·경로·브랜치·명령/모델 필드 거부 계약
   - Source Blob SHA: `e4c221425b6a9f0448610e826c475f1cdfe856a6`
   - Supporting test: `tests/cline-development-request-contract.test.mjs` (Blob SHA `de50766ed87b476fff57d8fe771878fb017aff4a`; inspected, not executed)
   - Classification: ZGMINI-specific policy; not a generic permission system
5. `lib/cline-development-sdk.mjs` — 고정된 로컬 Cline SDK 실행 조건·telemetry disable·tool-free 제한 및 transcript 검증
   - Source Blob SHA: `8947123e7d7f2ac0daf164def46cfa69d7b5cf2e`
   - Supporting test: `tests/cline-development-sdk.test.mjs` (Blob SHA `36dda8bcbce0aaf1dc436feb02850942c69c7809`; inspected, not executed)
   - Classification: runtime/host-specific adapter; execution stays behind dedicated trusted module
6. `lib/cloudflare-active-build-source-readonly-r1.mjs` — 활성 Cloudflare deployment traffic/version과 build commit provenance를 read-only 방식으로 대조
   - Source Blob SHA: `74be6ee7c8c23d351cb42ee6c575c4b9e2c3afd6`
   - Supporting test: `tests/cloudflare-active-build-source-readonly-r1.test.mjs` (Blob SHA `ed5971695e8f5a7466f33cab360b0a4d447a2304`; inspected, not executed)
   - Classification: provider-specific diagnostics; credential and GET authority stays caller-owned
7. `lib/cnn-index.mjs` — CNN publisher composite score·rating·freshness·history/component parsing
   - Source Blob SHA: `5baf257e6bf7f8bc316377c6006990adffdc0e9e`
   - Supporting test: `tests/cnn-index.test.mjs` (Blob SHA `46bfc30249ff0cad6e21ebc7f9f3ea776fd677db`; inspected, not executed)
   - Classification: source/domain-specific parser; CNN schema and freshness policy remain explicit
8. `lib/company-facts-archive-readonly.mjs` — SEC CompanyFacts ZIP index/CRC/CIK 검증과 bounded read-only inspection
   - Source Blob SHA: `1252e2e56ee72aace036241513481965614a8c3b`
   - Supporting test: 직접 대응하는 테스트 파일을 pinned tree에서 찾지 못함; test evidence 미확보
   - Classification: SEC archive/Node filesystem-specific; local file access and parser safety contract not a generic skill

## Reuse and authority assessment

- Reusable patterns worth extracting only after interface-level review: (1) exact-schema/allowlist/preimage validation, (2) bounded ZIP entry reads with CRC/identity checks, (3) read-only deployment/build provenance reconciliation.
- These are not yet approved shared skills. Cline request contracts and SDK settings are repository policy; Cloudflare adapter requires provider-specific schema and caller-owned credentials; CNN parser is tied to publisher fields/freshness rules; CompanyFacts requires local filesystem authority and SEC ZIP invariants; intro bootstrap depends on browser DOM/storage.
- No unrestricted shell, network, file write, deployment, provider, or publication authority is added. Any future extraction must preserve explicit caller-provided capabilities and source-specific constraints.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact duplicates vs prior canonical inventory | 0 |
| Source double-fetch Blob SHA match | 8/8 |
| Pinned Product tree SHA match | 8/8 |
| Related test files inspected | 7 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch260

- Unique reviewed paths: **1,047** (Controller **292**, Product **755**).
- MJS reviewed: **1,031**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,031 / 3,485 = 29.58%**; remaining **2,454 MJS**.
- Reviewed source paths are not equivalent to approved reusable skills or deployment completion.

Static-only. No tests run, PC access, provider requests, Cloudflare/SEC calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
