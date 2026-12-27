# `#8788` 미국 금리 지표(`RATE_R3`) 오버레이 검증 및 반영 계획서 (일반챗 GitHub API 전용)

- **추적 이슈**: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8788
- **상위 이슈**: https://github.com/ansqhd5774-Choi/zgmini/issues/2028
- **원본 소스 PR**: https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8783 (`85c7c098b005fafbd1a80ec72ab91f3ae6c83aea`, 전체 CI PASS)
- **작업 브랜치**: `feat/8788-rates-overlay-verification-20261227`
- **불변 오버레이 브랜치 (수정 금지)**: `release/2028-rates-readback-overlay-20261227` (`abef1e213797f13fab9d0c25a34616c800629b89`)
- **설치된 Controller Base SHA**: `dcfccd5df1af8453d70540f033b650fc335a0e84`
- **현재 공식 진행률**: **78%** (M0~M2 완료 · M3~M5 진행 대기)

> **실행 환경 원칙**: 본 계획서는 **일반챗(ChatGPT)의 GitHub API · PR · GitHub Actions CI · `#8656` 공용 오케스트레이터(`event-orchestration.yml`)** 만으로 완주 가능하도록 작성되었다. 로컬 샌드박스로 GitHub 원본 바이트를 전달해 `git`·`node` 명령을 직접 실행하지 않는다.

---

## 1. 기준 운영 환경 (`#8074` 관측 `2026-12-27T02:44:56.317Z`)

| 항목 | 확정 값 |
| --- | --- |
| 설치된 Controller Base SHA | `dcfccd5df1af8453d70540f033b650fc335a0e84` |
| Rates-only 오버레이 SHA | `abef1e213797f13fab9d0c25a34616c800629b89` |
| 오버레이 변경 파일 (2개 한정) | `controller/public-readback-registry.mjs` (`+22/-1`) · `controller/public-readback-spec.mjs` (`+1/-1`) |
| 현재 활성 Native Core SHA | `747b8e42d771b55af6f355ecf0908a925e3016f7` (`publicationExit: 0`, `marketStatus: VERIFIED`) |
| Watchdog / 설치 잠금 | `HEALTHY` · `activeInstallProcessCount: 0` |
| 공용 오케스트레이터 (`#8656`) | `ZGMINI_EVENT_ORCHESTRATION_JOB_V2` (`kind: "controller-update"`, `workflowBlobSha: 4574153e78644b3751d679a7d5cdffeb6a45eb5a`) |

---

## 2. 마일스톤 및 가중치 (합계 100%)

| 단계 | 작업 내용 (GitHub API · CI · `#8656` 전용) | 비중 | 상태 |
| --- | --- | :---: | :---: |
| **M0** | 현황 조사 · 원본 증거 확보 (`#8781`, `#8782`, `#8074`) | 20% | ✅ 완료 |
| **M1** | `RATE_R3` 고정 공개 readback 구현 및 CI 전체 통과 (`PR #8783`) | 30% | ✅ 완료 |
| **M2** | 설치본 `dcfccd5d` 기반 rates-only 2파일 오버레이 구성 (`abef1e21`) | 28% | ✅ 완료 |
| **M3** | **GitHub API · CI 기반 검증 확정** (변경 범위 2파일 · 변경분 동등성 재사용 · `PR #8783` CI PASS 증거 확정) | 8% | ⏳ 대기 |
| **M4** | **GitHub PR 기반 승인 준비** (`selectiveSource` Pin/Manifest + 스테이징 설치 이슈 + `#8656` V2 승인 PR CI 통과·병합) | 8% | ⏳ 대기 |
| **M5** | **자동 설치 완료 · 관측 · 종결** (`event-orchestration.yml` `SUCCEEDED` 영수증 · `#8074` 확인 · `100%` 원장 갱신 · `CLOSED`) | 6% | ⏳ 대기 |
| **합계** | | **100%** | **78%** |

---

## 3. 단계별 실행 기준

### M3 — GitHub API · CI 기반 검증 확정 (78% → 86%, 운영 쓰기 0건)
1. **범위 확인 (GitHub Compare API)**: `dcfccd5df1af8453d70540f033b650fc335a0e84...abef1e213797f13fab9d0c25a34616c800629b89` 비교 결과가 정확히 `controller/public-readback-registry.mjs`, `controller/public-readback-spec.mjs` **2개 파일**인지 확인한다.
2. **변경분 동등성 확인**: 이미 확보된 `#8788` 댓글 증거(각 기준 커밋 대비 `RATE_R3` 변경분 동등성 2/2 PASS)를 재사용한다. (전체 파일 Blob SHA가 다른 것은 기준 커밋 차이이므로 정상이며 재실패로 판정하지 않는다.)
3. **CI 검증 증거 확인 (GitHub Checks API)**: `PR #8783` (`85c7c098`)의 모든 GitHub Actions 체크 PASS 결과를 공식 회귀 테스트 증거로 확정한다.
4. 위 3건의 URL을 `#8788` 공식 진행 원장에 기록하고 **86%** 로 갱신한다.

### M4 — Selective Pin / Manifest 및 `#8656` 승인 PR (86% → 94%)
1. GitHub API/PR로 아래 2개 승인 파일을 작성한다.
   - `approvals/controller-selective-targets/abef1e213797f13fab9d0c25a34616c800629b89.json`
   - `approvals/controller-updates/abef1e213797f13fab9d0c25a34616c800629b89.json`
   - **`AGENTS.md` 필수 규칙**: `approval.ref`는 반드시 `.../commit/<selectiveSource.mainSha>` 또는 `approvals/controller-selective-targets/abef1e213797f13fab9d0c25a34616c800629b89.json`이 실제로 포함된 승인 PR을 가리킨다 (`SELECTIVE_PIN_NOT_IN_APPROVAL_PR` 방지).
2. 스테이징 설치 이슈(`orchestration-controller-update-8788`, 라벨 없음)를 생성하고 `approvals/orchestration/8788.json`(`ZGMINI_EVENT_ORCHESTRATION_JOB_V2`, `kind: "controller-update"`, `workflowBlobSha: "4574153e78644b3751d679a7d5cdffeb6a45eb5a"`)을 승인 PR에 포함한다.
3. 승인 PR의 **GitHub Actions CI 전체 PASS** 후 병합하고, `#8788` 공식 진행 원장을 **94%** 로 갱신한다.

### M5 — `#8656` 자동 설치 · `#8074` 관측 · 종결 (94% → 100%)
1. `event-orchestration.yml`이 자동으로 import 의존성 검사(`verifyRelativeClosure` 포함) · 설치 · 관측을 수행한다.
   - **`AGENTS.md` 규칙**: `#8788`의 오케스트레이션 배너가 `🟢 진행 중` / `⏳ 설치 잠금 대기`이면 **수동 개입·중복 요청·라벨 수정·승인 JSON 해제 금지**. `🔴 중단 (FAILED/BLOCKED)`일 때만 `firstFail`·`code` 기준으로 조치한다.
2. `results/maintenance-*.json`의 `SUCCEEDED` 영수증과 `#8074`의 신규 Controller SHA·Watchdog `HEALTHY`·Native Core(`747b8e42…`) 보존을 GitHub API로 확인한다.
3. 모든 증거 URL을 첨부해 `#8788` 공식 진행 원장을 **100%** 로 갱신하고 `completed`로 `CLOSED` 처리한다.
4. 상위 이슈 `zgmini#2028`에 `#8788` 종결 링크 1건을 남긴다.

---

## 4. 절대 금지 사항
- `release/2028-rates-readback-overlay-20261227` (`abef1e21`) 및 `controller/*.mjs` 임의 수정·force-push 금지.
- M4 정규 승인 PR 병합 전 운영 설치 요청 금지.
- Alpaca 재사용(`#5197`), `E:\ZGmini` 보호 파일 직접 수정, `ZGMINI-PC-Local-Korea` 활성화, Core `PT3H` 주기 축소 금지.
- `RUNNING` / `WAITING_INSTALL_LOCK` 상태의 `#8656` 자동화에 수동 개입 금지.
