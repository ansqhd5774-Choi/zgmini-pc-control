# #8564 작업 계획 — 라벨·제목 불일치 시 즉시 오류 안내 댓글 자동 작성

- **이슈**: `https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8564`
- **작업 브랜치**: `feat/8564-label-title-mismatch-comment-20261224`
- **기반 사건**: `#8563` (`pc-maintenance` 라벨 이슈를 정식 제목 `pc-controller-update` 대신 `pc-maintenance`로 잘못 제출 → 무응답으로 2분 49초 지연, 오너가 직접 발견·수정)

## 1. 목표
승인·제어용 라벨(`pc-maintenance`, `pc-job`, `pc-writer-b-install`)이 붙은 이슈의 제목이 정식 계약과 불일치하면, **GitHub-hosted (`ubuntu-24.04`) 전용 읽기 전용 검증**으로 즉시 오류 사유와 올바른 권장 제목을 안내하는 댓글을 자동 작성합니다.

## 2. 확인된 정식 라벨–제목 매핑 (기준선)

> 구현 시 `.github/workflows/` 및 `tools/` 전체를 한 번 더 `git grep`으로 전수 확인해 누락이 0건임을 보장하십시오.

1. **`pc-maintenance`**
   - `pc-controller-update` (`tools/maintenance-request.mjs`, `tools/update.mjs`)
   - `pc-independent-cas-refresh-preimage` (`.github/workflows/pc-independent-cas-refresh-preflight.yml`, `tools/shared-ops-watchdog-compatibility.mjs`)
   - `pc-independent-cas-readonly` (`.github/workflows/pc-independent-cas-refresh-preflight.yml`)
   - `pc-independent-cas-approval-candidate` (`.github/workflows/pc-independent-cas-refresh-preflight.yml`)
   - `pc-watchdog-b-upgrade` (`.github/workflows/pc-watchdog-b-upgrade-once.yml`)
   - `pc-watchdog-protected-drift-readonly` (`.github/workflows/pc-watchdog-b-upgrade-once.yml`)
   - `pc-watchdog-activation-first-fail-readonly` (`.github/workflows/pc-watchdog-b-upgrade-once.yml`)
   - `pc-watchdog-handoff-status-readonly` (`.github/workflows/pc-watchdog-b-upgrade-once.yml`)
   - `pc-watchdog-guardian-activate` (`.github/workflows/pc-watchdog-guardian-activate-once.yml`)
   - *(전수 조사에서 추가 정식 제목이 발견되면 함께 등록)*
2. **`pc-job`**
   - `pc-job` (`tools/pc-job-request.mjs`)
3. **`pc-writer-b-install`**
   - 기존 `shared-resource/issue-admission.mjs`의 `APPROVAL_ROUTES` (`pc-writer-source-install`, `pc-inflation-official-manual-once`) 및 `DELEGATED_EXACT_TITLES`를 **직접 import 재사용**하여 위임 제목 오탐을 0건으로 유지합니다.

## 3. 작업 경로 (구체적 파일 목록)

| 구분 | 경로 | 역할 |
| --- | --- | --- |
| 신규 모듈 | `shared-resource/issue-label-title-guard.mjs` | 순수 검증 함수 `evaluateIssueLabelTitle(issue)`, 본문 JSON(`schema`, `operation`) 기반 권장 제목 추론, 고정 마커 포함 오류 댓글 본문 생성 |
| 신규 리포터 | `shared-resource/issue-label-title-guard-report.mjs` | `GITHUB_EVENT_PATH` 읽기, 소유자/저장소 신원 검증, 기존 댓글 마커 중복 확인, `issues.createComment` 호출 |
| 신규 워크플로 | `.github/workflows/issue-label-title-guard.yml` | `issues: [opened, edited, labeled]`, `runs-on: ubuntu-24.04`, `permissions: contents: read, issues: write`, 이슈 단위 `concurrency` 직렬화 |
| 신규 테스트 | `tests/issue-label-title-guard.test.mjs` | 단위/회귀 테스트 (오탐 방지, `#8563` 재현, 중복 방지, 시크릿/원문 미노출) |
| 참조(수정 없음) | `shared-resource/issue-admission.mjs` | `APPROVAL_ROUTES`, `DELEGATED_EXACT_TITLES` 재사용 |
| 참조(수정 없음) | `tools/maintenance-request.mjs` | `pc-controller-update` / `pc-maintenance` 계약 확인 |
| 참조(수정 없음) | `tools/pc-job-request.mjs` | `pc-job` 계약 확인 |
| 참조(수정 없음) | `tools/shared-ops-watchdog-compatibility.mjs` | `pc-independent-cas-refresh-preimage` 계약 확인 |
| 참조(수정 없음) | `.github/workflows/pc-watchdog-b-upgrade-once.yml` | Watchdog 정식 제목 목록 |
| 참조(수정 없음) | `.github/workflows/pc-watchdog-guardian-activate-once.yml` | Watchdog Guardian 정식 제목 |
| 참조(수정 없음) | `.github/workflows/pc-independent-cas-refresh-preflight.yml` | Independent CAS 정식 제목 목록 |

> **선택 안내**: 기존 `.github/workflows/pc-shared-issue-admission.yml`은 건드리지 않고 `.github/workflows/issue-label-title-guard.yml`로 분리하면 기존 승인 경로 회귀 위험을 최소화할 수 있습니다.

## 4. 댓글 계약 및 중복 방지
- 고정 HTML 마커: `<!-- zgmini-issue-label-title-mismatch -->`
- 동일 이슈에 이미 해당 마커 댓글이 존재하면 **중복 댓글을 작성하지 않습니다**.
- 댓글에는 비민감 구조화 정보만 포함합니다:
  - `code=ISSUE_LABEL_TITLE_MISMATCH`
  - `actualLabels`: 매칭된 감시 라벨 목록
  - `actualTitle`: 실제 제출된 제목(최대 길이 제한 및 개행 제거)
  - `expectedTitles`: 해당 라벨에서 허용되는 정식 제목 목록
  - `recommendedTitle`: 본문 JSON의 `schema`/`operation`으로 특정 가능할 때 1건(불가 시 `null`)
  - 안내 문구: `중복 이슈를 생성하지 말고 기존 이슈 제목을 수정하십시오.`
- 시크릿 및 이슈 본문 원문은 댓글에 절대 출력하지 않습니다.

## 5. 단계별 작업 계획
1. **전수 조사**: `.github/workflows/` 및 `tools/`에서 `pc-maintenance`, `pc-job`, `pc-writer-b-install`에 연결된 모든 정식 제목을 확인.
2. **순수 검증 모듈 구현**: `shared-resource/issue-label-title-guard.mjs` 작성.
   - `evaluateIssueLabelTitle({ title, labels, body, pull_request })` → `{ status: 'MATCH' | 'SKIPPED' | 'MISMATCH', ... }`
   - 본문 JSON 파싱 성공 시 `schema`/`operation`으로 `recommendedTitle` 추론 (예: `ZGMINI_PC_MAINTENANCE_REQUEST_V1` + `controller-update` → `pc-controller-update`).
   - 파싱 실패 시 예외를 던지지 않고 `recommendedTitle: null`로 안전하게 반환.
3. **리포터 스크립트 구현**: `shared-resource/issue-label-title-guard-report.mjs` 작성.
   - `GITHUB_REPOSITORY === 'ansqhd5774-Choi/zgmini-pc-control'`, `repository.id === 1442936296`, `repository.owner.id === 327938088`, `actor_id === 327938088`, `issue.user.id === 327938088` 검증.
   - `pull_request`가 있거나 감시 라벨이 없으면 즉시 정상 종료(댓글 0건).
   - `MISMATCH`일 때 기존 댓글 목록을 페이지네이션 조회해 마커 중복 여부를 확인한 뒤 없을 때만 댓글 생성.
4. **워크플로 추가**: `.github/workflows/issue-label-title-guard.yml`
   - `on.issues.types: [opened, edited, labeled]`
   - `runs-on: ubuntu-24.04` (self-hosted 금지)
   - `permissions: contents: read, issues: write`
   - `concurrency: group: issue-label-title-guard-${{ github.event.issue.number }}` (`cancel-in-progress: false`)
   - Action SHA 고정 방식은 기존 `.github/workflows/pc-shared-issue-admission.yml`과 동일하게 유지.
5. **단위 테스트 작성 및 검증**: `tests/issue-label-title-guard.test.mjs`
   - 정상 통과: `pc-maintenance` 등록 제목 전수, `pc-job`, `pc-writer-b-install` (`APPROVAL_ROUTES` + `DELEGATED_EXACT_TITLES`).
   - `#8563` 재현: label `pc-maintenance` + title `pc-maintenance` + body `{schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1', operation:'controller-update'}` → `MISMATCH`, `recommendedTitle === 'pc-controller-update'`.
   - `pc-job` 불일치: label `pc-job` + title `pc-maintenance` → `MISMATCH`, `expectedTitles: ['pc-job']`.
   - PR 이슈, 감시 라벨 없는 일반 이슈 → `SKIPPED`.
   - 본문 비JSON/시크릿 포함 시 댓글에 원문/시크릿 미노출.
   - 기존 마커 댓글 존재 시 댓글 작성 API 호출 0건.
6. **검증 및 PR 병합**:
   - `node --test tests/issue-label-title-guard.test.mjs shared-resource/issue-admission-inflation.test.mjs`
   - PR 생성 → CI 전수 통과 → `main` 병합.

## 6. 작업자 지시문 (복사·전달용)
```text
#8564 구현 지시문 — 라벨·제목 불일치 즉시 오류 안내 댓글 자동화

1. 작업 대상
- 저장소: ansqhd5774-Choi/zgmini-pc-control
- 이슈: #8564
- 작업 브랜치: feat/8564-label-title-mismatch-comment-20261224
- 계획 문서: docs/plans/8564-label-title-mismatch-comment-20261224.md

2. 구현 요구사항
- 먼저 `docs/plans/8564-label-title-mismatch-comment-20261224.md`를 읽고,
  `.github/workflows/` 및 `tools/`에서 `pc-maintenance`, `pc-job`, `pc-writer-b-install`과 연결된 정식 제목을 전수 확인하십시오.
- 아래 4개 신규 파일만 추가하여 최소·안전하게 구현하십시오:
  1) shared-resource/issue-label-title-guard.mjs
  2) shared-resource/issue-label-title-guard-report.mjs
  3) .github/workflows/issue-label-title-guard.yml
  4) tests/issue-label-title-guard.test.mjs
- `pc-writer-b-install` 허용 제목은 기존 `shared-resource/issue-admission.mjs`의 `APPROVAL_ROUTES` 및 `DELEGATED_EXACT_TITLES`를 재사용해 오탐을 0건으로 유지하십시오.
- `#8563` 재현(label=pc-maintenance, title=pc-maintenance, schema=ZGMINI_PC_MAINTENANCE_REQUEST_V1, operation=controller-update → recommendedTitle=pc-controller-update),
  고정 마커(`<!-- zgmini-issue-label-title-mismatch -->`) 중복 댓글 방지, 본문 원문/시크릿 미노출을 테스트로 검증하십시오.

3. 금지 사항
- self-hosted 러너 사용 금지 (`runs-on: ubuntu-24.04` 전용).
- 운영 PC·Controller·Maintenance·Watchdog 파일 수정 금지.
- 기존 승인·실행 워크플로의 권한/조건 완화 금지.

4. 완료 기준
- `node --test tests/issue-label-title-guard.test.mjs shared-resource/issue-admission-inflation.test.mjs` 통과.
- PR 생성 및 전체 CI 통과 후 #8564에 PR 링크와 결과를 기록하십시오.
```
