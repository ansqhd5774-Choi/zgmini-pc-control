# #7716 W05 Build ↔ Active Version 내부 비교 — 설계·검증 원장 (2026-12-16)

## 목적·범위
- 원본 기능 이슈: [zgmini #2335](https://github.com/ansqhd5774-Choi/zgmini/issues/2335) **CLOSED**, 핵심 기능 및 사용자의 PC/모바일 전구간 확인 완료.
- 별도 검증 이슈: [zgmini-pc-control #7716](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7716).
- 기존 [W05 실행 #7684](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7684)에서 활성 배포·도메인 PASS 및 운영 쓰기 0. 정확 GitHub Check↔active Version 매칭은 미검증.
- 신규 UI 문구/Tooltip/화면 변경, Cloudflare 배포·DNS·D1·제어 정책 변경 금지.

## 읽어 확인한 코드 경계
1. `controller/w05-cloudflare-deployment-readonly.mjs`: Cloudflare GET으로 active deployment, 활성 version detail, traffic, domain 검증. `CF_EXPECTED_VERSION`은 2026-11-24 역사 배포 핀 `f115f82d-e0e5-4f31-9000-fbb9bbc467ae`; 바꿔서 현재 Check 증명으로 삼지 않는다.
2. `controller/common.mjs`: `projectW05CloudflarePublicVerdict`는 공개 결과의 Cloudflare 식별자·provenance를 보호하며 `currentMainSourceMatch:'UNKNOWN'`, `cloudflareSourceShaAttested:false`로 둔다. 공개 응답의 `activeVersions:[{}]`은 확인 오류가 아닌 계약에 따른 값.
3. `docs/CLOUDFLARE_OFFICIAL_PC_READONLY_STANDARD.md`: (a) 활성 배포 조회, (c) GitHub Check와 version 일치, (d) Cloudflare source SHA 독립 증명을 분리. 후자는 GitHub 동일성 증명만으로 true가 되지 않는다.

## 구현 전 필수 조건
- 이 저장소의 AGENTS.md, 기존 W05 테스트, 공용 결과 투영 계약, operation allowlist, 독립 B 운영 설치 절차 확인.
- 정확 비교에 쓸 Check Version ID는 **trusted GitHub API의 정확한 repository/commit SHA/name/conclusion**, issuer 및 충분한 메타데이터에서 도출할 것. Issue body, PR 설명, 임의 인자에 들어온 UUID를 신뢰하지 않는다.
- GitHub Check가 version ID를 공개하는지, 파싱할 수 있는 안정된 API 필드/정확한 Check Run provenance와 기존 인증 방식이 있는지 확인. 없으면 설계 상태를 `UNKNOWN`으로 유지한다. 새로운 광범위 API 토큰 발급 금지.
- 공식 Cloudflare 읽기 경로는 기존 고정 GET 및 Windows OAuth를 유지한다. 공개 전송에서 Deployment ID, Version ID, 토큰, 계정 식별자, raw Check 내용을 공개하지 않는다.

## 권장 내부 판정 계약 (설계, 구현 아님)
- `MATCH`: GitHub Check가 **동일 소스 SHA**의 완료/success이며, 신뢰된 Check에 **정확히 하나**의 build Version이 귀속됨. Cloudflare 실제 활성 목록은 정확히 단일 Version/100%, 그 Version과 Check Version이 같음. 같은 시점의 결과 원장과 연결.
- `MISMATCH`: 위 Check 귀속이 확실하고 활성 목록 역시 정상이며 두 Version ID가 명시적으로 다름. 이 자체로 배포 장애가 확정된 것은 아니므로 release 상태/원하는 traffic 전략을 별도 해석.
- `UNKNOWN`: Check 부재/중복/버전 정보 없음/잘못된 SHA·Check 귀속/스키마 불명/분할 traffic/Cloudflare·GitHub 조회 실패/시각적 race/메타데이터 불충분.
- 공개 결과는 boolean 또는 `MATCH|MISMATCH|UNKNOWN`과 검증 가능한 최소 비식별 상태·시각만. 기존 `sourceShaVerified:false`는 Cloudflare API 독립 증명 없이는 변경 금지.

## 회귀 테스트 필수
- 같은 Version/100%, 다른 Version/100%, 다중 활성/트래픽 분할, 신규 Check 0개/2개, Check 실패 및 진행 중, Check 다른 SHA, Version ID 누락·파싱 모호, Cloudflare 버전 조회 실패, 응답시점 변경, 공개 문자열 UUID·OAuth·account/raw 응답 노출 0.
- 기존 W05 PASS/STATE_UNKNOWN 구분 유지, 기존 고정 역사 Version 검증 유지 또는 별도 증거로 명시, 무관한 PC operation 불변.
- 기존 test/CI만 활용. 운영 설치 전 exact PR SHA 및 CI 재조회. 소스 CI=운영 설치/배포 일치 증명 아님.

## 진행원장
| 단계 | 상태 | 근거·남은 일 |
| --- | --- | --- |
| 1. 기존 #2335/#7684 증거 대조 | DONE | Github 이슈·W05 결과 |
| 2. W05/공개 projection 원인 확인 | DONE | 위 소스·표준 문서 |
| 3. 중복 이슈 조사 및 별도 #7716 생성 | DONE | #7716 |
| 4. 실행 설계·검증 범위 문서화 | DONE | 본 문서 |
| 5. 실제 GitHub Check provenance 계약·테스트 조사 | PENDING | 미증명은 UNKNOWN |
| 6. 최소 구현·fixture·기존 CI | PENDING | 보안·운영 계약 사전 충족 |
| 7. 운영 PC 독립 B 설치 및 실측 비교 | PENDING | 별도 정규 설치·readback; 무단 배포 금지 |

**현재 판정:** #2335 100% 완료 유지. #7716은 증거 강화 별도 과제이며, 실제 source code/CI/PC 실측 PASS를 아직 주장하지 않음.


## 2026-12-16 후속 검증 — 정확 PR HEAD/기술 계약 재확인

- Draft [PR #7718](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7718) 정확 HEAD `1685d72dead771e90897130e67820619141b874d`의 `pull_request` GitHub Actions 3개 **completed/success**:
  - [Development lifecycle advisory](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49742031576)
  - [Intake focused regression](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49742031884)
  - [ZGMINI Agent Handoff PR Evidence CI](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49742031937)
- `main...branch` 조회: branch ahead 3 commits, behind 1 commit. 변경 파일 **3개 추가만**: 격리 비교 후보 모듈, 해당 테스트, 본 원장. 기존 설치된 W05, 공개 projection, 운영 설정을 수정하지 않음.
- GitHub 공식 REST Check Run 스키마는 `head_sha`, `name`, `app`, `status`, `conclusion`, `output.title/summary/text` 등을 제공하나 **보편적인 versionIds 필드는 없음**. Cloudflare 공식 Git integration 문서는 Check의 Details에서 Build ID와 Worker Script를 확인한다고 안내하며, Build ID를 Worker Version ID로 간주해서는 안 됨. 실제 해당 Cloudflare Check의 신뢰된 Version 필드/형식은 아직 조회 증명되지 않음.
- 따라서 후보 `compareW05BuildActiveCandidate`의 `checkRuns[].versionIds`는 **현재 테스트 fixture용 계약**이다. 신뢰된 API 추출·인증이 연결되지 않았고, `MATCH`도 `STRUCTURAL_CANDIDATE_ONLY`이므로 운영 PASS로 사용 금지.
- 현재 단계 상태: 1~4 DONE / 5 PARTIAL(공식 스키마·기존 API 활용 코드 조사, 정확 Cloudflare Check Version provenance 미검증) / 6 PARTIAL(격리 함수·테스트·PR CI 3 PASS, 실제 인증 연결 없음) / 7 NOT_STARTED(운영 설치·실측 없음).
- 재개 조건: 신뢰된 Check Run에서 정확 SHA+발행 App+유일한 Worker Version ID를 어떤 필드로 받는지 검증. Check 출력의 Build ID만 존재하면 `UNKNOWN`으로 중단. 인증·CAS·비밀정보 보호를 우회하지 않고, #2335 완료와 분리 유지.


## 최신 실행 원장 — 2026-12-16 (본 절 우선)
- 원본 [PR #7718](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7718) Draft 유지. 격리 코드/테스트 최신 소스 SHA `adb34d08471aa52b8191432902f8069df0088147`.
- **공식 Check 신뢰 원본:** GitHub API의 zgmini 커밋 50511618… check-runs 15건 중 Cloudflare Check Run 153130858459 정확 1건, App ID 85455/slug cloudflare-workers-and-pages, completed/success, output.summary에 Version ID `7a3c3762-c0d6-4e18-8e69-0677f7956a42`; Build ID는 `72d0659d-f365-4be8-a074-af8bfb83c53d`로 구분.
- **격리 구현:** `normalizeW05CloudflareChecks()`는 정확 SHA/App/이름/상태/유일한 Version ID 확인. `observeW05BuildActiveCandidate()`는 고정 GitHub GET만 사용하고 주입된 Cloudflare 읽기 반환과 비교. 실패·누락 시 `UNKNOWN`, 식별자 비공개. 이 새 함수는 실제 설치된 W05 operation에 **미연결**.
- **회귀 테스트 추가:** 고정 GET 주소/방식, 인증 실패, 전송 실패, 중복·잘린 Check, 활성 버전 미검증, 클라우드 조회 오류, 정보 비노출.
- **수정 금지 기존 코드:** 기존 `w05-cloudflare-deployment-readonly.mjs`, `common.mjs` 공개 비식별 projection, `config/operations.json`, Workflow/UI/D1/Cloudflare 배포 모두 변경 0건. PR에는 격리 모듈·테스트·이 문서 3개 파일만.
- **운영 상태:** 구성/테스트 코드는 후보. 결과의 `STRUCTURAL_CANDIDATE_ONLY`를 생산 배포 동일성 PASS로 승격 금지. 실제 PC 설치·호출 및 같은 시점 활성 Version 증거 없음.
- **단계:** 1~5 DONE, 6 PARTIAL(격리 소스·테스트 추가, 최신 정확 HEAD CI 별도 회수), 7 NOT_STARTED(정규 B 적용 및 실PC 비교). 완료 기준이 아닌 단계별 현황.
- **다음:** GitHub CI 최신 HEAD 회수, 설치 파일 해시/기존 CAS 계약 확인, 필요시 최소 정규 B 적용과 비식별 실PC readback. 실패·정보 부재는 `UNKNOWN` 유지.
