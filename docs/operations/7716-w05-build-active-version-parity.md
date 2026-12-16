# #7716 W05 Build ↔ Active Version 내부 비교 — 설계·검증 원장 (2026-12-16)

## 최종 실PC 증거 — 2026-12-17 01:15 KST (현재 판정 정본)

**SOURCE_ATTESTATION_PASS**. 아래 과거 `BUILDS_AUTH_BLOCKED / OPERATIONAL_PARITY_UNVERIFIED`는 Builds API 전용 경로의 당시 기록이다. Builds API 권한 확대를 출처 검증의 필수 Gate로 재사용하지 않는다.

- 기존 W05의 source 검증·Wrangler OAuth·고정 GET으로 활성 Deployment/Version/100% 트래픽/도메인 조회 성공.
- 인증된 `gh api --hostname github.com`으로 정확 커밋 `44cbcfa1447472f6c2e5adf320d78f293465d443`의 공식 Cloudflare Check를 조회. 고정 저장소·Worker 이름·App ID/slug·정확 head SHA·completed/success·유일한 Version ID 검증.
- 동일 Version과 비교한 뒤 W05를 다시 읽어 Deployment ID와 전체 Version 집합 불변 확인. **현재 활성 코드 ↔ 해당 Git 커밋 연결 PASS**. 날짜가 가깝다는 이유나 최신 빌드라는 이유로 일치시킨 것이 아니다.
- [실측 JSON](../../results/7716-live-source-attestation-20261217.json), 관련 회귀검사 54/54 PASS. 운영 설치·재배포·토큰 변경·D1 쓰기 없음.

### 재사용 실행 경로

운영 PC의 인증된 Codex/터미널에서 검증한 이 저장소 checkout을 작업 폴더로 사용한다. 기존 Node·GitHub CLI·Wrangler OAuth를 재사용한다.

```powershell
& 'E:\ZGmini\runtime\node.exe' tools/w05-live-source-attestation.mjs 44cbcfa1447472f6c2e5adf320d78f293465d443
```

새 배포 검증에는 대상의 정확한 40자리 커밋 SHA를 전달한다. 성공은 `PASS / OFFICIAL_CHECK_AND_STABLE_ACTIVE_VERSION_MATCH`, `sourceShaAttested=true`, `trafficPercentage=100`이다. 잘못된 SHA·불완전 Check·신뢰되지 않은 App·분할 트래픽·조회 실패·중간 배포 전환은 UNKNOWN, 다른 Version은 MISMATCH이며 **사이트 기능 장애와 구분**한다. 실패 시 재배포·토큰 변경·무조건 반복 실행하지 않는다. 인증정보와 원본 API 응답은 출력하지 않는다.

**한계:** 이 증거는 기록된 시각의 운영 배포에 대한 것이다. 이후 배포까지 보장하지 않는다. 기존 원격 `w05-cloudflare-build-active-parity-readonly`의 Builds API 전용 구현·401/403과 공개 projection은 변경하지 않았으며, 그 경로 자체의 복구를 선언하지 않는다. 별도의 인증된 로컬 대조 경로로 #7716의 출처 검증 목표를 충족했다. 신규 Controller 설치나 동일 실패 A 재접수는 필요 없다.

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


---

## 2026-12-17 운영 실측 확정 원장 (이 절을 최우선으로 해석)

**상태:** `SOURCE_MERGED / CONTROLLER_INSTALLED / A_EXECUTED / BUILDS_AUTH_BLOCKED / OPERATIONAL_PARITY_UNVERIFIED`.

이 문서 위쪽의 `PENDING`, `NOT_STARTED`, PR Draft 등은 2026-12-16 당시의 **역사 스냅샷**이다. 현재 상태를 설명하지 않으며 해당 작업을 다시 생성하거나 실행해서는 안 된다.

### 완료된 증거 (중복 실행 금지)

| 단계 | 공식 증거 | 최종 판정 |
| --- | --- | --- |
| 소스 비교기·출처 소유자·활성 SHA 결속 | [#7840](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7840), [#7844](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7844), [#7845](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7845) | MERGED |
| W05 운영 A 진입점·기존 OAuth 읽기 | [#7846](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7846) | MERGED, 소스 CI PASS |
| 실제 PC Controller 3파일 선택 설치 | [#7850](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7850), 사후 [#7853](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7853) | 설치 PASS, 보호 상태 유지 |
| 활성 Deployment·100% Version·도메인 | [#7855](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7855) | PASS, **source SHA 인증 아님** |
| Builds 오류 코드 분리 소스·2파일 승인 | [#7856](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7856), [#7857](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7857) | MERGED |
| 설치된 Controller 진단 선택 B·사후 A | [#7859](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7859), [#7860](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7860) | `actualControllerSha=a2f3b148942564da663e41aa8e0eab514c4b8179`, `SUCCEEDED`, postcheck PASS |
| 추가 실PC W05 A (정확 1회) | [#7867](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7867), [Run 49840271552](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49840271552), [원본 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/49840271552-1-seat-5.json) | `STATE_UNKNOWN / CF_BUILD_ACTIVE_VERSION_UNVERIFIED`; `comparisonOutcome=UNKNOWN`; `verificationReason=BUILDS_OAUTH_PERMISSION_UNVERIFIED`, 출처 인증 false, 운영 쓰기 0 |

주의: #7867의 GitHub Actions `success`는 **정상 실행·결과 반환**을 의미하며 활성 Worker 버전 동일성 PASS가 아니다. 현재 공개 enum은 Cloudflare Builds GET에서 **401 또는 403을 묶어** 표시한다. 어느 상태 코드였는지, 토큰이 user-owned인지 account-owned인지, 정확한 권한 부재인지까지는 판정되지 않는다. 이 근거를 배포 불일치, 실제 장애 또는 잘못된 버전의 증거로 확대 해석하지 않는다.

### Cloudflare 공식 문서로 재확인한 권한·대체 조회의 한계

- [Builds API reference](https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/): Builds API는 Cloudflare **사용자 신원으로 동작해야** 하며 account-owned token은 권한 설정이 있어도 `Invalid token`을 반환할 수 있다. 가이드의 user-owned token 권한에는 `Workers Builds Configuration: Edit`와 `Workers Scripts: Read`가 명시되어 있다.
- [Get builds by Worker version](https://developers.cloudflare.com/api/builds/versions/methods/get/): 공식 endpoint `GET /accounts/{account_id}/builds/builds?version_ids={version_ids}`, 허용 권한 표에는 `Workers Metadata Read-Only`, `Workers CI Read`, `Workers CI Write` 등이 별도로 표기된다. **문서 간 명칭 차이를 근거로 임의 권한 추가 또는 사용 중인 OAuth의 호환성을 가정하지 않는다.**
- [Get Worker Version](https://developers.cloudflare.com/api/workers/versions/methods/get/): 기존 Scripts/Workers 읽기 권한으로 Version을 볼 수 있으나 일반적인 `source`는 **버전을 생성한 클라이언트**를 뜻한다. Version ID·생성 시간·`source=wrangler`·annotation만으로 Git commit SHA를 독립적으로 증명할 수 없다.
- [Cloudflare API token troubleshooting](https://developers.cloudflare.com/fundamentals/api/troubleshooting/): token 활성 상태 확인은 별도 표준 GET을 제공하지만 활성 여부만으로 Builds endpoint의 사용자 신원·scope를 증명하지 않는다.

### 다음 작업 (외부 승인/권한 선결)

1. **원본 인증 정보를 외부에 전송하지 않고** Cloudflare 계정 소유자가 현재 자격증명의 *사용자/계정 토큰 구분*과 Builds API 권한·리소스 범위를 정식 확인한다. 필요한 범위는 먼저 Cloudflare 공식 최소 읽기 권한 계약으로 검토한다. **채팅·GitHub 이슈/PR·CI 로그로 토큰 자체를 제출하지 않는다.**
2. 승인·설정이 완료된 경우에만 기존 PC의 **승인된 자격증명 조회 체인**으로 같은 활성 Deployment를 조회하고, Version→Build commit→GitHub Check를 동일 시점에 확인한다. 새 credential/token 발급·승인 없는 권한 확대·운영 UI/DB/Cloudflare 배포 작업을 이 문서가 허가하지 않는다.
3. 원본 Controller 설치·Core PASS·A 실행은 **완료된 영수증을 재사용**, 재요청 금지. 별도 승인 후 필요할 때에만 새로운 고유 단회 A를 실시하고, `STATE_UNKNOWN`이면 원인만 기록한다.
4. 독립성이 확보된 권한·버전·소스 attestation이 없으면 공개 결과의 `sourceShaAttested=false`와 `operationalVersionParityAttested=false`를 계속 유지한다. #7716 종료 조건을 충족하지 못했으므로 **OPEN 유지**. 제품 #2335는 **CLOSED 유지**.

**미해결 1개:** Cloudflare Builds API를 통한 실제 활성 Version→GitHub 커밋의 승인된 신원·권한 하 출처 인증. 재실행 대상 기존 PC 영수증 0개. 현재 버전의 실제 배포 장애로 확정된 건수 0건.
