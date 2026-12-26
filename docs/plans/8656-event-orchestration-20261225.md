> 최신 상태 (2026-12-26): M0~M6 완료. 단일 승인 Controller-only 운영 시범에서 자동 병합·설치·운영 검증·원장·종결을 확인했다. [현행 실행 지침 및 실제 증거](../operations/event-orchestration.md)를 재사용한다. 아래 최초 계획과 착수 지시는 이력이다.

# #8656 작업 계획서 및 운영 지침 — GitHub 이벤트 기반 개발 연속 실행 오케스트레이션

- **이슈**: `https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8656`
- **저장소**: `ansqhd5774-Choi/zgmini-pc-control`
- **연관 저장소**: `ansqhd5774-Choi/zgmini`
- **작업 브랜치**: `feat/8656-event-orchestration-20261225`
- **작성일**: 2026-12-25

---

## 1. 목표 및 단계적 상용화 전략
최초 승인된 개발 작업의 커밋 이후 **CI → 병합 → 원본 SHA256 · import/export 전수 검증 · Preimage/Effect 생성 → 설치 → 운영 검증(`#8074` 8번) → 진행 원장 갱신 → 종결**을 추가 AI API 없이 GitHub 이벤트·상태 머신으로 연속 수행합니다.

- **정상 경로**: GPT 반복 호출 및 사용자 수동 재지시 **0회**.
- **예외 경로(`FAILED` / `BLOCKED`)**: 해당 업무만 정지하고 안전한 원본 로그·`FIRST_FAIL`·재개 조건을 기존 업무 이슈에 기록. 사용자와 GPT가 원인 수정 후 실패 단계부터 재개.
- **단계적 출시 권장**:
  - **Phase 1 (우선 상용화 — M0 → M1 → M2)**: 변경 파일 전수 조사 + 상대 `import`/named `export` 누락 검증 + `Preimage`/`Effect` JSON 자동 생성·검증. *(체감 수작업·설치 사고를 가장 크게 줄이는 구간)*
  - **Phase 2 (확장 — M3 → M4 → M5 → M6)**: 설치 요청·영수증 연결 → `#8074` 운영 검증 → 기존 업무 이슈 자동 갱신/종결 → 예외 재개 → 종단 시범 검증.

---

## 2. 아키텍처 핵심 제약 (M1에서 반드시 선결할 과제)

1. **`GITHUB_TOKEN` 이벤트 체이닝 제한 & 오너 신원 계약 (`actor_id == 327938088`)**
   - GitHub Actions는 무한루프 방지 정책 때문에 **`GITHUB_TOKEN`으로 생성한 이슈·PR·병합은 후속 Actions 워크플로를 자동 트리거하지 않습니다.**
   - 또한 `zgmini-pc-control`의 보안 계약은 대부분 **`actor_id == 327938088` (오너 계정)**을 요구합니다.
   - 따라서 M1에서 **트리거 전달 방식**(예: `workflow_dispatch`, `repository_dispatch`, 단일 오케스트레이션 워크플로 내부 상태 전이, 또는 제한 범위 토큰/GitHub App과 오너 신원 검증의 호환 설계)을 명확히 확정해야 M2~M3 구현에서 막히지 않습니다.
2. **기존 2중 승인 계약 보존**
   - 기존 구조는 **오너 승인 PR + 오너 요청 이슈**의 2단계 승인입니다.
   - `ci-approval/public-owner-submission-scope.mjs`, `tools/controller-update-approval-preflight.mjs` 등 기존 보안 테스트를 약화시키지 않고, **"최초 1회 오너 승인 범위(대상 저장소·브랜치·파일·작업 종류) 내에서만 연속 실행"**하는 경계를 M1에 명문화합니다.
   - 미승인·범위 초과·stale HEAD는 즉시 `BLOCKED`로 정지합니다.

---

## 3. 작업 경로 (기존 재사용 + 신규 후보)

### 기존 재사용 대상 (중복 구현 금지)
| 파일 / 경로 | 재사용 역할 |
| --- | --- |
| `tools/shared-ops-pc-local-publisher.mjs` | `#8074` 상시 운영 원장 및 8번 진단(`publicationExit`, `marketStatus`, `marketValidationIssues`, `marketFailures`) |
| `shared-resource/issue-label-title-guard.mjs` | `#8564` 라벨–제목 불일치 검증 및 권장 제목 추론 |
| `shared-resource/issue-admission.mjs` | 승인 라우트 및 위임 제목 레지스트리 |
| `tools/controller-update-approval-preflight.mjs` | Controller 갱신 계약 사전 검증 및 상세 오류 반환 |
| `tools/maintenance-contract.mjs` | 유지보수/설치 요청 스키마·계약 검증 |
| `tools/maintenance-request.mjs` | `pc-controller-update` / `pc-writer-source-install` 요청 계약 |
| `tools/pc-job-request.mjs` | `pc-job` 요청 계약 (Preimage 읽기 전용 포함) |
| `zgmini/scripts/check-candidate-writer-scheduled-r3.mjs` | Cloudflare 빌드 게이트(환경변수 fixture 키 호환성 점검 대상) |

### 신규 구현 후보 (M0~M1 조사 후 확정)
- `orchestration/state-machine.mjs` — `PENDING / RUNNING / SUCCESS / FAILED / BLOCKED` 순수 상태 전이, 중복 방지(idempotency), 무한 재시도 차단
- `orchestration/dependency-and-effect-builder.mjs` — `git diff` 기반 변경 파일·상대 `import`/named `export` 전수 검증, SHA256 산출, `A`/`M` 및 Preimage/Effect JSON 생성
- `orchestration/ledger-updater.mjs` — 기존 업무 이슈 증거 기반 진행률·`FIRST_FAIL`·원본 로그 링크·승인 조건부 자동 종결
- `.github/workflows/event-orchestration.yml` — **`runs-on: ubuntu-24.04` 전용** 오케스트레이션 워크플로(self-hosted 러너 점유 금지)
- `tests/event-orchestration.test.mjs` — 상태 전이, 중복 이벤트, stale HEAD, 승인 누락, 영수증 불일치, import 누락 차단 회귀 테스트

---

## 4. 단계별 작업 계획 (M0 ~ M6)

| 단계 | 비중 | 작업 내용 | 완료 기준 |
| --- | ---: | --- | --- |
| **M0** | 10% | 양 저장소(`zgmini`, `zgmini-pc-control`) 기존 Workflow·Controller·영수증·승인 계약 전수조사, 연결/단절 매트릭스 작성 (최근 상용화 자산 포함) | 재사용 vs 신규 목록 확정, 중복 구현 0건 |
| **M1** | 15% | 이벤트/상태 머신 설계: 작업 ID, exact HEAD, `GITHUB_TOKEN` 체이닝 해법, `actor_id == 327938088` 호환, 승인 경계, 중복 방지, 재개 계약 확정 | 설계 문서 및 계약 테스트 스펙 확정 |
| **M2** | 20% | CI 완료 → 승인 확인 → 병합 → 원본 SHA256 · **import/export 의존성 전수 검증** · `A`/`M` · Preimage/Effect 자동 생성 및 검증 (Phase 1 우선 상용화) | 의존성 누락 0건 게이트 + 단위/회귀 PASS |
| **M3** | 20% | 승인된 설치 요청 → 기존 Controller 영수증 → `#8074` 8번 운영 검증/게시 경로 연결 (공용 대기열, stale SHA, 부분 실패, timeout 처리) | 격리 통합시험 PASS |
| **M4** | 15% | 기존 업무 이슈 진행 원장 자동 갱신(증거 기반 진행률, `FIRST_FAIL`, 안전한 로그 링크, PR/요청 링크) 및 승인된 완료 조건에서만 자동 종결 | 마커 멱등성·민감정보 미노출 테스트 PASS |
| **M5** | 10% | `FAILED`/`BLOCKED` 후 수정 및 안전 재개 (동일 업무 ID, 불확실 설치 결과 선조회, 영향 단계만 무효화, 무한 재시도 금지) | 실패·재개 회귀 테스트 PASS |
| **M6** | 10% | 격리 통합시험 + exact HEAD CI + 단일 시범 업무 종단 검증 + 기존 기능 보존 확인 + 완료 원장 | 운영 시범 증거 확보 및 종결 |

---

## 5. 필수 작업 지침 (상용화 운영 안전 규칙)

1. **`#8074` 상시 운영 원장 우선 조회**
   - 운영 Core/Controller SHA, 무결성, `publicationExit`, `marketStatus`, `marketValidationIssues`, `marketFailures` 확인 시 `zgmini-pc-control#8074`를 최우선으로 조회합니다. 중복 Controller 진단 요청을 금지합니다.
2. **`#8564` 라벨·제목 가드 및 접수 계약 준수**
   - 모든 자동/수동 요청 생성 시 `pc-maintenance` / `pc-job` / `pc-writer-b-install` 라벨과 정식 제목 계약(`pc-controller-update`, `pc-writer-source-install`, `pc-job`)을 사전 검증합니다.
3. **`#5197` Alpaca 영구 폐기 준수**
   - Alpaca는 2026-12-02 사용자 결정 및 `#5197`로 공식 폐기되었습니다. 신규 호출·재사용·복구·진단·재언급을 전면 금지하며, `#8074` 23번 `alpacaPresent=false`는 **정상 폐기 상태**로 판정합니다.
4. **Native Core B 의존성 전수 검증 (M2 필수 게이트)**
   - Manifest/Effect 생성 시 변경 파일의 모든 상대 `import` 경로 및 named `export` 존재 여부를 전수 검사합니다(과거 `korea-publication.mjs` `verifyKoreaPublication` 누락으로 발생한 `pubExit=1` 재발 방지).
   - `config.json` 수동 수정 절대 금지.
5. **Cloudflare 빌드 게이트 호환성 점검**
   - 환경변수·스케줄러 변경을 포함하는 업무는 `zgmini/scripts/check-candidate-writer-scheduled-r3.mjs` 등 빌드 게이트의 더미 fixture 키(`FSC_API_KEY`, `BOK_API_KEY` 등)를 함께 검증합니다.
6. **스케줄러 및 구버전 작업 보호**
   - `ZGMINI-PC-Local-Core` `PT3H` 주기(`collect-local.mjs` 1회당 최대 6개 Job 다중 수집)를 유지합니다.
   - 구버전 `ZGMINI-PC-Local-Korea`(`72e78ff9`, `Disabled`)를 절대 재활성화하지 않습니다.
7. **실행·보안·원장 원칙**
   - 오케스트레이션 워크플로 자체는 **`runs-on: ubuntu-24.04` 전용**으로 실행해 self-hosted 러너를 점유하지 않습니다.
   - 공개 이슈에 시크릿·토큰·비허용 본문 원문을 절대 출력하지 않습니다.
   - 전역 차단 신규 도입 금지(업무별 독립 병렬 처리 유지), 무한 재시도 금지.
   - 미검증·소스 CI 통과만으로 운영 완료 판정 금지.

---

## 6. 작업자 지시문 (복사·전달용)
```text
#8656 작업 지시문 — GitHub 이벤트 기반 개발 연속 실행 오케스트레이션

1. 작업 대상
- 저장소: ansqhd5774-Choi/zgmini-pc-control (연관: ansqhd5774-Choi/zgmini)
- 관리 이슈: #8656 (현재 0%)
- 작업 브랜치: feat/8656-event-orchestration-20261225
- 계획·지침 문서: docs/plans/8656-event-orchestration-20261225.md

2. 착수 순서 (Phase 1 우선: M0 → M1 → M2)
- 먼저 계획 문서를 읽고 M0(양 저장소 기존 자동화·승인 계약·연결/단절 매트릭스 전수조사)부터 시작하십시오.
- M1에서 반드시 아래 2가지를 먼저 확정하십시오:
  1) GITHUB_TOKEN 이벤트 체이닝 제한과 기존 오너 신원 계약(actor_id == 327938088)을 어떻게 양립시킬지.
  2) 기존 2중 승인 계약(public-owner-submission-scope / controller-update-approval-preflight)을 약화시키지 않는 "최초 1회 오너 승인 범위 내 연속 실행" 경계.
- M2(변경 파일 SHA256 + 상대 import/named export 누락 0건 검증 + Preimage/Effect 자동 생성·검증)를 우선 상용화하고, 이후 M3 → M6으로 확장하십시오.

3. 필수 재사용 및 안전 지침
- 기존 자산 재사용(중복 구현 금지): #8074(8번 진단 포함), #8564(라벨·제목 가드), issue-admission, controller-update-approval-preflight, maintenance-contract/request, pc-job-request.
- #5197 Alpaca 전면 폐기 준수 (alpacaPresent=false는 정상 폐기 상태, 재언급/재사용 금지).
- 환경변수 변경 시 zgmini/scripts/check-candidate-writer-scheduled-r3.mjs 등 Cloudflare 빌드 게이트 fixture 점검 포함.
- 오케스트레이션 자체는 runs-on: ubuntu-24.04 전용(self-hosted 점유 금지), 공개 이슈 민감정보 노출 금지, 무한 재시도 금지.
- ZGMINI-PC-Local-Core PT3H 유지 및 구버전 ZGMINI-PC-Local-Korea(72e78ff9, Disabled) 재활성화 절대 금지.

4. 보고 방식
- 매 마일스톤 완료 시 실제 커밋 SHA, 테스트/CI 결과, 검증 증거를 #8656 진행 원장에 기록하고 미검증 항목은 완료 처리하지 마십시오.
```
