# ZGMINI 공통 스킬 라이브러리 및 조합 운영 지침 R2.0

## 1. 목적 및 2단계 프로젝트 구조

모든 GPT 담당자와 Cline이 검증된 기술을 공동으로 검색·재사용·조합·축적하여 다음을 달성한다.

- 반복적인 스크립트·조회기·실행기 재작성 제거
- 전체 개발·진단·검증 소요 시간 단축
- GitHub API 및 도구 호출 횟수 절감
- 실패·재시도·사용자 개입 최소화
- 담당자 간 실행 품질의 상향 평준화

### 2단계 로드맵
- **1단계 — 공통 스킬 라이브러리 구축 (단위 기술 표준화)**
  - 이미 운영 중인 검증 스크립트·모듈·A급 조회기를 단일 색인(`SKILL_INDEX.json`)에 등록한다.
  - 각 스킬의 **입력·출력·권한·멱등성·검증 등급**을 표준화해 누구나 바로 실행·연결할 수 있게 만든다.
- **2단계 — 스킬 조합 극대화 (파이프라인·병렬 실행·부분 복구)**
  - 1단계에서 검증된 단위 스킬(`PROD_VERIFIED`)을 작업 유형별 **조합 레시피(`recipes/*.json`)**로 묶는다.
  - 순차·병렬 실행, 단계별 체크포인트 저장, 실패 단계만 부분 재실행하는 구조로 큰 작업을 최소 호출로 완결한다.

> **최상위 원칙**: 이 지침의 목적은 스킬 개수나 문서를 늘리는 것이 아니라 **본업의 성공률과 속도를 높이는 것**이다. 본업 완료보다 스킬 분류·문서화가 앞서서는 안 된다.

---

## 2. 단일 저장소 구조 (SSOT)

공통 색인은 운영 제어 저장소(`ansqhd5774-Choi/zgmini-pc-control`)에 단일 기준으로 두고, 실제 코드가 `zgmini` 또는 `zgmini-pc-control`에 이미 있으면 **절대 복제하지 않고 경로·커밋 SHA로 참조**한다. 본 지침 문서는 기존 `#6869` 운영 문서와 함께 `docs/operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md`에 보관한다.

```text
zgmini-pc-control/
├─ docs/operations/
│  └─ ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md  # 본 운영 지침 (R2.0)
└─ skills/
   ├─ SKILL_INDEX.json        # 기계 판독용 단일 마스터 색인 (담당자/Cline 최우선 조회 대상)
   ├─ SKILL_INDEX.md          # 사람·GPT 빠른 열람용 요약표 (1줄 요약 중심)
   └─ recipes/                # [2단계] 검증된 멀티 스킬 조합 레시피
      ├─ diag-live-ui-r1.json
      ├─ deploy-writer-verify-r1.json
      └─ diag-ops-incident-r1.json
```

---

## 3. 스킬 분류 체계 (ID 규칙)

스킬 ID는 `<영역>-<기능>-r<버전>` 형식으로 통일한다.

| 접두어 | 담당 영역 | 예시 |
| --- | --- | --- |
| `GH-` | GitHub PR·CI·이슈·API 한도 안전 조회 | `GH-PR-FILES-SHA-R1`, `GH-RATE-LIMIT-R1` |
| `PC-` | Controller·Runner·Watchdog·유지보수·A급 원격 조회 | `PC-RUNNER-STATUS-R1`, `PC-A-READ-FILE-R1` |
| `CF-` | Cloudflare Workers·D1·Build vs Active 대조·라이브 번들 검사 | `CF-LIVE-BUNDLE-DIFF-R1`, `CF-W05-VERSION-PARITY-R1` |
| `WR-` | PC Native Writer·Core·SQLite·D1 게시 및 재조회 | `WR-PUBLISH-READBACK-R1`, `WR-LAST-RUN-INSPECT-R1` |
| `UI-` | 운영 페이지 HTML/JS/API·브라우저 PC/모바일 실화면 검증 | `UI-LIVE-DOM-CHECK-R1`, `UI-MARKET-SCORE-CHECK-R1` |
| `MON-` | PC 모니터·외부 공급자 상태·로컬 이상 알람 | `MON-PROVIDER-HEALTH-R1`, `MON-BLOCKED-CHECK-R1` |

---

## 4. 단위 스킬 표준 규격 (1단계 등록 스키마)

2단계에서 스킬을 자동으로 이어 붙일 수 있도록 `SKILL_INDEX.json`의 각 항목은 아래 **고정 스키마**로 등록한다.

```json
{
  "id": "CF-LIVE-BUNDLE-DIFF-R1",
  "name": "운영 페이지 실제 제공 JS 번들 심볼 대조",
  "category": "CF",
  "purpose": "운영 URL이 실제로 내려주는 JS 번들에 특정 기능 심볼이 포함됐는지 1회 확인",
  "source": {
    "repo": "ansqhd5774-Choi/zgmini-pc-control",
    "path": "tools/check-live-bundle.mjs",
    "entry": "checkLiveBundle",
    "commit": "<40-char-sha>"
  },
  "effectClass": "READ_ONLY",
  "idempotent": true,
  "requiresApproval": false,
  "inputs": {
    "url": "string (required)",
    "patterns": "string[] (required)"
  },
  "outputs": {
    "cfCacheStatus": "string",
    "matchedAssets": "string[]",
    "symbolFound": "boolean"
  },
  "runCommand": "node tools/check-live-bundle.mjs --url <URL> --pattern <REGEX>",
  "constraints": {
    "timeoutSec": 30,
    "githubApiCalls": 0,
    "dependencies": ["node>=20"]
  },
  "failureRecovery": {
    "retryableErrors": ["ETIMEDOUT", "HTTP_5XX"],
    "maxRetries": 1,
    "nonRetryableErrors": ["HTTP_404", "INVALID_URL"],
    "fallback": "쿼리스트링(?_cb=timestamp)으로 캐시 우회 1회 재확인"
  },
  "verification": {
    "status": "PROD_VERIFIED",
    "evidenceRef": "zgmini#2362 / 2026-12-16 live run"
  },
  "composition": {
    "canRunInParallel": true,
    "typicalPrev": ["GH-PR-FILES-SHA-R1"],
    "typicalNext": ["UI-LIVE-DOM-CHECK-R1"],
    "replaces": null
  }
}
```

### 권한·효과 등급 (`effectClass`)
- `READ_ONLY`: 조회·검증 전용. 병렬 실행 자유, 승인 불필요.
- `WRITE_LOCAL`: 로컬 파일·브랜치·테스트 생성. 대상 경로 충돌 없을 때만 병렬 허용.
- `WRITE_PROD`: 운영 PC 설치·D1 게시·Cloudflare 배포·메인 병합. **반드시 순차 실행**, 사전 검증 + 사후 재조회 필수.

### 검증 등급 (`verification.status`)
- `CANDIDATE`: 코드 존재만 확인. **2단계 자동 조합 투입 금지.**
- `TEST_VERIFIED`: 단위/통합 테스트 통과. 단독·제한적 사용 가능.
- `PROD_VERIFIED`: 실제 운영 실행 성공 증거 확보. **2단계 조합 기본 대상.**
- `DEPRECATED`: 더 나은 스킬로 대체됨 (`replacedBy` 명시, 신규 사용 금지).

---

## 5. 작업자 표준 행동 절차 (모든 담당자·Cline 공통)

모든 작업은 아래 **5단계 순서**로 진행한다.

1. **1회 빠른 검색 (최대 1턴)**
   - 새 스크립트나 조회 명령을 짜기 전에 `skills/SKILL_INDEX.json`을 1회 확인한다.
   - 적합한 스킬이 있으면 즉시 채택하고, 없으면 지체 없이 본업을 진행한다. (색인 검색을 차단 Gate로 만들지 않는다.)
2. **조합 계획 수립**
   - 필요한 스킬을 **읽기(병렬 가능) → 판단 → 쓰기(순차) → 사후 검증(읽기)** 순서로 배치한다.
   - 기존 완료 증거가 있는 앞단계는 건너뛴다.
3. **실행 및 체크포인트 기록**
   - 각 단계 완료 시 `stepId / skillId / status / keyOutput`을 남긴다.
   - PC 원격 요청(`pc-job`)을 사용할 경우 JSON 본문은 **반드시 들여쓰기 없는 한 줄 compact JSON**으로 작성한다(`NON_COMPACT_BODY` 방지).
4. **실패 분류 및 부분 복구**
   - 실패 시 전체를 처음부터 재실행하지 않고, 원인을 아래 4가지로 먼저 분류한다.
     - `TRANSPORT_ERROR` (네트워크·API 일시 오류·결과 전달 누락) → 최대 1회 재시도 또는 결과 파일 재조회
     - `INPUT_FORMAT_ERROR` (JSON 형식·인자 오류) → 형식 수정 후 해당 단계만 재실행
     - `LOGIC_OR_ENV_ERROR` (실제 코드·데이터·환경 결함) → 즉시 재시도 중단, 원인 확정 후 최소 수정
     - `POLICY_BLOCKED` (권한·승인·유지보수 잠금 차단) → 우회 시도 금지, 차단 코드 그대로 보고
5. **본업 완료 후 후행 등록 (조건부)**
   - 본업이 끝난 뒤, **2회 이상 재사용 가치가 있는 신규/개선 기술만** `SKILL_INDEX.json`에 후보 등록 또는 승격 PR을 올린다.
   - 1회성 임시 스크립트는 등록하지 않는다.

---

## 6. 2단계 스킬 조합(Recipe) 표준 규격 및 실전 예시

2단계에서는 자주 반복되는 복합 업무를 `skills/recipes/*.json`으로 조합해 **한 번의 흐름으로 완결**한다.

### 조합 규칙
1. **병렬 그룹(`parallel`)**: `effectClass === "READ_ONLY"`이고 서로 의존성이 없는 스킬만 묶는다.
2. **순차 게이트(`dependsOn`)**: 앞 단계의 핵심 출력 조건이 충족되지 않으면 뒷단계를 실행하지 않고 즉시 분기(Branch) 또는 중단한다.
3. **체크포인트 재개(`resumeFrom`)**: 3단계에서 실패했다면 1~2단계의 저장된 출력을 그대로 재사용하고 3단계부터 재개한다.
4. **조합 투입 제한**: `WRITE_PROD`가 포함된 레시피는 모든 구성 스킬이 `PROD_VERIFIED`여야 한다.

### 실전 조합 예시 3가지

#### 예시 A. 프론트엔드 반영 누락 진단 레시피 (`diag-live-ui-r1`)
- **Step 1 (병렬, `READ_ONLY`)**:
  - `GH-PR-FILES-SHA-R1`: 병합된 PR의 실제 수정 파일·심볼 확인
  - `CF-LIVE-BUNDLE-DIFF-R1`: 운영 URL이 내려주는 실제 JS 번들에 해당 심볼 존재 여부 확인
- **분기**:
  - 번들에 심볼 없음 → `CF-W05-VERSION-PARITY-R1` (Build vs Active Worker 불일치 진단)
  - 번들에 심볼 있음 → `UI-LIVE-DOM-CHECK-R1` (실제 운영 데이터 조건·CSS·PC/모바일 DOM 검증)
- **효과**: 구버전 배포 의심으로 불필요한 PR·PC 작업·재배포 루프를 도는 실수를 원천 차단.

#### 예시 B. Writer 변경 배포 및 검증 레시피 (`deploy-writer-verify-r1`)
- **Step 1 (`READ_ONLY`)**: 로컬 단위 테스트 + 대상 커밋 SHA 고정
- **Step 2 (`WRITE_PROD`, 순차)**: 운영 Writer 선택 설치 (`PC-WRITER-INSTALL-R1`)
- **Step 3 (`READ_ONLY`, 순차)**: `WR-LAST-RUN-INSPECT-R1` + `UI-MARKET-SCORE-CHECK-R1` (공개 API 재조회)
- **부분 복구**: Step 3에서 D1 반영 지연 시 Step 2를 재설치하지 않고 Step 3만 재확인.

#### 예시 C. 운영 장애 1차 진단 레시피 (`diag-ops-incident-r1`)
- **Step 1 (병렬, `READ_ONLY`)**:
  - `PC-RUNNER-STATUS-R1` (Runner 6/6 상태)
  - `MON-BLOCKED-CHECK-R1` (최근 유지보수·차단 코드)
  - `MON-PROVIDER-HEALTH-R1` (외부 공급자 14/14, 22/22 상태)
- **Step 2**: 병목 위치(Runner / 유지보수 / 공급자 / Writer)를 1분 안에 단일 특정 후 해당 트랙만 복구.

---

## 7. 효율 측정 및 금지 사항

### 실측 비교 지표 (추정치 보고 금지)
- 작업당 소요 시간 (분)
- 작업당 GitHub API / 도구 호출 수
- 동일 기능 코드 재작성 횟수
- 원인 미확인 반복 실패·재시도 횟수
- 사용자 추가 개입·재지시 횟수

### 절대 금지 사항
1. `SKILL_INDEX.json`에 `PROD_VERIFIED`로 존재하는 정상 기술의 재개발·복제
2. 목적과 무관한 저장소 전체 파일 전수 조사 반복
3. 스킬 개수·조사 건수 채우기용 형식적 이슈·PR·문서 생성
4. 본업을 미루고 스킬 등록·정리에 턴을 소모하는 행위
5. 동일 원인(`LOGIC_OR_ENV_ERROR`, `POLICY_BLOCKED`)에 대한 무지성 2회 이상 반복 실행
6. `CANDIDATE` 단계 기술을 검증 없이 운영 조합 레시피에 투입하는 행위
7. 기존 보안·권한 정책 임의 우회 또는 정상 운영 컴포넌트 불필요 수정
8. 새로운 전역 필수 승인 Gate 추가

---

## 8. 단계별 완료 기준 (Definition of Done)

### 1단계 완료 기준 (공통 스킬 라이브러리)
- `skills/SKILL_INDEX.json` 및 `skills/SKILL_INDEX.md`가 생성되어 `main`에 반영됨
- 기존 ZGMINI 핵심 운영 기술 최소 **10~15개**가 표준 스키마(입출력·권한·검증 등급 포함)로 등록됨
- 등록된 스킬 중 운영 필수 조회·검증 스킬이 실제 실행 증거와 함께 `PROD_VERIFIED`로 확정됨
- 서로 다른 2개 이상의 담당자/세션이 색인만 보고 기존 스킬을 재사용해 본업을 완료한 실증 기록 확보

### 2단계 완료 기준 (스킬 조합 극대화)
- 자주 반복되는 핵심 업무 **3개 이상**이 `skills/recipes/*.json`으로 표준화됨
- 각 레시피가 **병렬 읽기 + 순차 쓰기 + 체크포인트 부분 복구**로 실제 운영 작업에 적용·검증됨
- 기존 단발 작업 대비 **API 호출 수·재시도 횟수·소요 시간·사용자 개입 감소**가 실측 수치로 확인됨

---

## 9. 작업 완료 보고 형식 (간결 원칙)

모든 담당자는 작업 종료 시 아래 6항목만 핵심 위주로 보고한다. (해당 없으면 `없음` 1줄)

1. **실제 완료된 작업 및 검증 증거** (URL / 커밋 SHA / 실행 결과)
2. **재사용·조합한 스킬** (스킬 ID 또는 레시피 ID + 실행 순서)
3. **신규 등록·승격한 스킬** (ID, 검증 등급)
4. **남은 문제 및 실패 분류** (`TRANSPORT` / `INPUT_FORMAT` / `LOGIC_OR_ENV` / `POLICY_BLOCKED`)
5. **실측 효율 변화** (측정된 항목만)
6. **다음 실행 단계 및 인계 정보** (다른 GPT가 자동 학습하지 못하므로 필수 정보만 압축 전달)
