# `#8788` 일반챗 전용 작업 지시문 (GitHub API · CI · `#8656` 전용)

```text
대상 이슈: ansqhd5774-Choi/zgmini-pc-control#8788 (상위: zgmini#2028)
작업 브랜치: feat/8788-rates-overlay-verification-20261227
불변 오버레이(수정 금지): release/2028-rates-readback-overlay-20261227 (abef1e213797f13fab9d0c25a34616c800629b89)
설치된 Controller Base SHA: dcfccd5df1af8453d70540f033b650fc335a0e84
원본 소스 PR: ansqhd5774-Choi/zgmini-pc-control#8783 (85c7c098b005fafbd1a80ec72ab91f3ae6c83aea, 전체 CI PASS)
현재 활성 Native Core SHA: 747b8e42d771b55af6f355ecf0908a925e3016f7 (#8074 기준 publicationExit=0, marketStatus=VERIFIED)
현재 공식 진행률: 78% (M0~M2 완료 / 잔여: M3 8% + M4 8% + M5 6%)
작업 계획서: docs/plans/8788_RATES_OVERLAY_VERIFICATION_PLAN_20261227.md

[중요 — 일반챗 실행 환경 규칙]
- 로컬 코드 샌드박스로 GitHub 원본 파일을 넘겨 실행하려 하지 마라.
- 모든 확인·승인·검증은 GitHub API 조회, PR 생성, GitHub Actions CI 결과,
  #8656 공용 오케스트레이터(event-orchestration.yml)만 사용한다.
- import 의존성 폐포 검사(verifyRelativeClosure) 및 설치 실행은 #8656 GitHub Actions와
  PC Controller가 자동으로 수행한다.

[절대 금지 사항]
- M4 정규 승인 PR 병합 전 수동 운영 설치 요청 금지.
- release/2028-rates-readback-overlay-20261227(abef1e21) 및 controller/*.mjs 수정·force-push 금지.
- Alpaca 재사용(#5197), E:\ZGmini 보호 파일 수정, ZGMINI-PC-Local-Korea 활성화, Core PT3H 주기 축소 금지.
- #8656 오케스트레이션 배너가 RUNNING/WAITING_INSTALL_LOCK일 때
  중복 이슈/PR 생성, 라벨·제목 수동 변경, 승인 JSON 해제·수정 금지 (FAILED/BLOCKED일 때만 개입).
- 마일스톤 완료 시 진행 원장 갱신 필수 (M3 86% → M4 94% → M5 100%).

[실행 순서]
1. M3 — GitHub API · CI 기반 검증 확정 (78% → 86%, 운영 쓰기 0건)
   - GitHub Compare API로 dcfccd5df1af8453d70540f033b650fc335a0e84...abef1e213797f13fab9d0c25a34616c800629b89
     변경 파일이 정확히 아래 2개인지 확인:
     (1) controller/public-readback-registry.mjs
     (2) controller/public-readback-spec.mjs
   - 기존 #8788 재검증 댓글(RATE_R3 변경분 동등성 2/2 PASS)을 유효 증거로 재사용.
     (기준 커밋 차이로 인한 전체 파일 Blob SHA 차이는 정상이며 중단 사유가 아님.)
   - GitHub Checks API로 PR #8783(85c7c098)의 전체 CI PASS 결과를 회귀 테스트 증거로 확정.
   - 위 3건 URL을 첨부해 #8788 공식 진행 원장을 86%로 갱신.

2. M4 — Selective Pin/Manifest 및 #8656 승인 PR (86% → 94%)
   - GitHub PR로 아래 파일을 작성:
     - approvals/controller-selective-targets/abef1e213797f13fab9d0c25a34616c800629b89.json
     - approvals/controller-updates/abef1e213797f13fab9d0c25a34616c800629b89.json
   - 필수 규칙(AGENTS.md): approval.ref는 반드시 .../commit/<selectiveSource.mainSha> 또는
     selective-targets 파일이 실제로 포함된 승인 PR을 가리킬 것 (SELECTIVE_PIN_NOT_IN_APPROVAL_PR 방지).
   - 라벨 없는 스테이징 설치 이슈를 만들고 approvals/orchestration/8788.json
     (ZGMINI_EVENT_ORCHESTRATION_JOB_V2, kind: "controller-update",
      workflowBlobSha: "4574153e78644b3751d679a7d5cdffeb6a45eb5a")을 같은 승인 PR에 포함.
   - 승인 PR의 GitHub Actions CI 전체 PASS 확인 후 병합.
   - 병합 증거를 #8788 공식 진행 원장에 기록하고 94%로 갱신.

3. M5 — #8656 자동 설치 확인 · #8074 관측 · 종결 (94% → 100%)
   - 병합으로 자동 실행된 event-orchestration.yml 완료 및
     results/maintenance-*.json의 SUCCEEDED 영수증을 GitHub API로 확인 (수동 재요청 금지).
   - #8074에서 신규 Controller SHA · Watchdog HEALTHY · Native Core(747b8e42…) 보존 확인.
   - 모든 증거 URL을 첨부해 #8788 공식 진행 원장을 100%로 갱신하고 이슈를 completed로 CLOSED 처리.
   - 상위 이슈 zgmini#2028에 #8788 종결 결과 링크 1건을 남기고 완료 보고.

[실패 시 원칙]
- 승인 PR CI 실패 또는 #8656 배너가 FAILED/BLOCKED일 때만 개입하여
  정확한 firstFail · code · GitHub Actions 로그 URL을 #8788에 기록하고 중단·보고한다.
```
