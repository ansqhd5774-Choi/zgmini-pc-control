# Batch261 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B260, Blob SHA `14e40c1b2c8aea90e6070b0a92a544aa3c0856d1`. Repository + path exact-match exclusion ran before selection.
- Selected 8 Product `.mjs` paths absent from all 1,047 previous records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. SHA repeatability **8/8**; each repeated source SHA equals the pinned recursive-tree entry SHA **8/8**.
- Supporting test files available for 6 assets were reviewed (one R10 UI helper and one fiscal-calendar helper lack a direct exact-name test). **No tests executed**.

## Selected assets

1. `app/asset-bubble/asset-r10-history-ui-r1.mjs` — 검증된 R10 점수·raw 6요인 조인 후 실제 분기 관측치만 UI trend에 결합; 점수와 원본 증거는 불변
   - Source Blob SHA: `44a100e68416885f3d16392337fe13720d7c76ce`
   - Supporting test: 직접 대응 테스트 미확인; 인접 호출부/계약만으로 테스트 완료 주장 안 함
   - Classification: ZGMINI Product/data contract; existing caller retains source, storage and publication authority
2. `app/asset-bubble/asset-r10-source-vintage-r2.mjs` — 동일 macro content fingerprint와 source vintage metadata의 보수적 join gate
   - Source Blob SHA: `563b8b61dee6487e07cd47cea9330a59c22c1ddc`
   - Supporting test: `tests/asset-r10-source-vintage-r2.test.mjs` (Blob SHA `b5bc2a06399842905b3f3a35442bc3884272bb65`; inspected only)
   - Classification: narrow source-vintage comparison candidate; still market/domain-specific
3. `lib/company-fiscal-calendar.mjs` — 고정 월말 회계연도 캘린더 및 SEC submission filing anchor 정합성 확인
   - Source Blob SHA: `c3eb095351257880cbd9d95733c1d26e7f0bcefa`
   - Supporting test: 직접 대응 테스트 미확인; 인접 호출부/계약만으로 테스트 완료 주장 안 함
   - Classification: pure calendar arithmetic candidate; fixed month-end/SEC filing scope
4. `lib/company-public-directory.mjs` — 승인된 공개 신원과 실제 저장 readback만으로 public directory projection 구성
   - Source Blob SHA: `584a12fbcb41f80291476207e6d2a78f59f934e5`
   - Supporting test: `tests/company-public-directory.test.mjs` (Blob SHA `b5a56ce3c7a50a4684d845002b921b595806f164`; inspected only)
   - Classification: ZGMINI Product/data contract; existing caller retains source, storage and publication authority
5. `lib/company-security-identity.mjs` — CIK/ticker/exchange 기준 순수 회사 identity resolver; 모호한 증권 식별 거부
   - Source Blob SHA: `6d54f0045fb3c7fb31d8c3ebcde6f4a1fcaac4eb`
   - Supporting test: `tests/company-security-identity.test.mjs` (Blob SHA `99603afad4edfbbe98c735240991c1ba77f7c049`; inspected only)
   - Classification: pure identity resolution candidate; explicit mapping snapshot required
6. `lib/company-stored-filing-source.mjs` — 저장된 SEC submissions·CIK 파일 identity 및 fiscal metadata를 read-only로 결합
   - Source Blob SHA: `879c6ef3ed87289d41c69df263e5cf9642b7a70`
   - Supporting test: `tests/company-stored-filing-source.test.mjs` (Blob SHA `3d84761dfbae60eed31c429834a0feb4209021b4`; inspected only)
   - Classification: ZGMINI Product/data contract; existing caller retains source, storage and publication authority
7. `lib/company-stored-registry.mjs` — 인증된 보관 receipt/현재 readback의 SEC registry candidate를 생성하되 listing·publication 권한 미부여
   - Source Blob SHA: `c4247323dce7d4c13afd9a6691a1d2d4fa5657b7`
   - Supporting test: `tests/company-stored-registry.test.mjs` (Blob SHA `84d79c22fe16e38dc4d6ef2b97ab6264f29e76f4`; inspected only)
   - Classification: ZGMINI Product/data contract; existing caller retains source, storage and publication authority
8. `lib/company-submissions-refresh.mjs` — 호출자가 제공하는 SEC guarded fetch/store에 한정된 bounded submissions refresh·CAS/readback 정책
   - Source Blob SHA: `e824921afee1c779fb729d395bd210efe084dc76`
   - Supporting test: `tests/company-submissions-refresh-store.test.mjs` (Blob SHA `e4fc0b32c1c3637268d97eb8752f373826aed2e6`; inspected only)
   - Classification: ZGMINI Product/data contract; existing caller retains source, storage and publication authority

## Reuse assessment / constraints

- Potential general patterns: identity resolver over a caller-supplied verified mapping, fixed-date calendar arithmetic, and exact content-vintage reconciliation.
- Domain-bound: Asset R10 history merge must preserve six-factor join, current-vintage-only and rights status; Company directory/registry must not turn candidates into listing universe or publication authority; stored filing reader requires locally retained SEC evidence; submissions refresh relies on caller's approved SEC shared guard, authenticated identity, quota bridge and durable CAS/readback store.
- No shared skill is approved or deployed by this static review. No API/credential/DB/file-write/scheduling capability is granted or extracted.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Related test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch261

- Unique reviewed paths: **1,055** (Controller **292**, Product **763**).
- MJS reviewed: **1,039**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,039 / 3,485 = 29.81%**; remaining **2,446 MJS**.
- These are reviewed source paths, not approved reusable-skill count or deployment coverage.

Static-only. No tests, PC access, SEC/provider requests, DB/D1/API operations, local writes, production, publication, installation, workflow, schedule or configuration changes.
