# #6869 — 등록 operation 77개 1차 분류

기준 commit `484f239bbe4ebdb8a9a42bf437098486dedf6b57`. 등록부 및 dispatcher 문자열 대조에 기반한 후보 분류이며 실행 가능성·범용성·성공률 확정 아님. A급 등록은 읽기 전용/안전성 자체의 독립 입증이 아님. 기존 코드 및 권한 변경 없음.

- 운영: 6
- 개발: 5
- 범용: 10
- 업무 전용: 51
- 격리·사건별: 5

| operation | 후보 분류 | timeout(s) | resource | dispatcher 문자열 |
|---|---|---:|---|---|
| ci-controller-b-policy-cas-readonly | 운영 | 60 | light | 있음 |
| runner-smoke | 개발 | 60 | light | 있음 |
| w06-fixed-receipt-readonly | 운영 | 60 | light | 있음 |
| controller-operating-audit-readonly | 범용 | 60 | light | 있음 |
| controller-s6-4069-journal-readonly | 운영 | 60 | light | 있음 |
| core-status | 범용 | 60 | light | 있음 |
| d05-lineage-readonly | 운영 | 60 | light | 있음 |
| sector-r3-dated-ledger-readonly | 업무 전용 | 60 | light | 있음 |
| sector-r3-d1-api-readback-readonly | 업무 전용 | 90 | light | 있음 |
| core-runtime-source-readonly | 범용 | 60 | light | 있음 |
| inflation-core-lock-observation-readonly | 업무 전용 | 240 | heavy | 있음 |
| inflation-event129-evidence-readonly | 업무 전용 | 90 | light | 있음 |
| shared-resource-release-readonly | 범용 | 60 | light | 있음 |
| writer-b-1063-recovery-readonly | 운영 | 60 | light | 있음 |
| pc-source-preflight | 범용 | 60 | light | 있음 |
| writer-install-preimage-readonly | 범용 | 60 | light | 있음 |
| writer-publication-evidence-readonly | 운영 | 60 | light | 있음 |
| employment-r6-d1-readback-readonly | 업무 전용 | 90 | light | 있음 |
| market-r54-d1-api-readback-readonly | 업무 전용 | 90 | light | 있음 |
| w05-five-key-d1-api-readback-readonly | 업무 전용 | 90 | light | 있음 |
| ionq-d1-readback-readonly | 업무 전용 | 90 | light | 있음 |
| consumption-r5-d1-api-readback-readonly | 업무 전용 | 90 | light | 있음 |
| w05-cloudflare-deployment-readonly | 업무 전용 | 90 | light | 있음 |
| w05-cloudflare-rum-readonly | 업무 전용 | 60 | light | 있음 |
| inflation7-d1-readback-readonly | 업무 전용 | 90 | light | 있음 |
| inflation19-d1-readback-readonly | 업무 전용 | 90 | light | 있음 |
| us-breadth-r17-preflight | 업무 전용 | 60 | light | 있음 |
| us-breadth-r17-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| r17-268-postcancel-readonly | 격리·사건별 | 90 | light | 있음 |
| pc-source-origin-readonly | 범용 | 60 | light | 있음 |
| r54-sixfile-inventory-readonly | 업무 전용 | 60 | light | 있음 |
| r54-runtime-binding-readonly | 업무 전용 | 60 | light | 있음 |
| r47-task-action-readonly | 업무 전용 | 60 | light | 있음 |
| release-calendar-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| company-universe-sources-readonly | 업무 전용 | 90 | light | 있음 |
| source-inventory-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| provider-activity-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| fear-greed-archive-status | 업무 전용 | 60 | light | 있음 |
| cnn-public-d1-api-readback-readonly | 업무 전용 | 90 | light | 있음 |
| market-calendar-r44-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| market-calendar-r44-input-audit-readonly | 업무 전용 | 60 | light | 있음 |
| market-calendar-r44-production-readonly | 업무 전용 | 60 | light | 있음 |
| market-calendar-er1-saved-status | 업무 전용 | 60 | light | 있음 |
| market-calendar-er1-nov30-availability | 업무 전용 | 60 | light | 있음 |
| asset-r10-publication-status | 업무 전용 | 60 | light | 있음 |
| asset-r10-source-readonly | 업무 전용 | 60 | light | 있음 |
| source-audit | 범용 | 60 | light | 있음 |
| theme-common-tests | 개발 | 180 | heavy | 있음 |
| theme-platform-shadow-readonly | 업무 전용 | 240 | heavy | 있음 |
| theme-l7-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| theme-nine-r32-raw-coverage-readonly | 업무 전용 | 240 | heavy | 있음 |
| inflation-a401-private23-readonly | 업무 전용 | 60 | light | 있음 |
| inflation-a407-integrity-readonly | 업무 전용 | 60 | light | 있음 |
| inflation-causal-saved-status | 업무 전용 | 60 | light | 있음 |
| inflation19-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| inflation-r2-local-readonly | 업무 전용 | 60 | light | 있음 |
| inflation-r2-d1-readback-readonly | 업무 전용 | 90 | light | 있음 |
| inflation-census-m3-archive-headers-readonly | 업무 전용 | 60 | light | 있음 |
| inflation-candidates-runtime-readonly | 업무 전용 | 60 | light | 있음 |
| isolation-proof | 격리·사건별 | 90 | light | 있음 |
| core-conflict-proof | 격리·사건별 | 30 | light | 있음 |
| failure-proof | 격리·사건별 | 30 | light | 있음 |
| timeout-proof | 격리·사건별 | 5 | light | 있음 |
| employment-r6-wal-memory-preflight | 업무 전용 | 60 | light | 있음 |
| employment-r6-candidate-stage-readonly | 업무 전용 | 240 | heavy | 있음 |
| employment-r6-host-cas-readonly | 업무 전용 | 60 | light | 있음 |
| employment-r6-collection-evidence-readonly | 업무 전용 | 60 | light | 있음 |
| employment-r6-raw-run-attestation-readonly | 업무 전용 | 90 | light | 있음 |
| earnings-bea-mfg-archive-readonly | 업무 전용 | 60 | light | 있음 |
| earnings-bea-unit-archive-readonly | 업무 전용 | 60 | light | 있음 |
| earnings-bea-nipa-capture-readonly | 업무 전용 | 60 | light | 있음 |
| w05-wpsfd42-service-readonly | 업무 전용 | 90 | light | 있음 |
| process-inventory-readonly | 범용 | 60 | light | 있음 |
| process-service-task-inventory-readonly | 범용 | 60 | light | 있음 |
| cline-communication-readonly | 개발 | 60 | light | 있음 |
| cline-fixed-communication | 개발 | 240 | heavy | 있음 |
| cline-development-proposal | 개발 | 240 | heavy | 있음 |

## 우선 검토
1. P1: process-inventory-readonly, process-service-task-inventory-readonly, pc-source-preflight, pc-source-origin-readonly, writer-install-preimage-readonly, core-status, source-audit. 입력/출력·경로·권한·실제 증거 확인 후 공통화.
2. P2: shared-resource-release-readonly, controller-operating-audit-readonly, core-runtime-source-readonly, runner-smoke. 기존 운영 경계 보존.
3. Cline 관련 3개는 #6568 검증 완료와 별개이며 현재 구현 상태를 재사용 가능 판정으로 확대하지 않는다. theme-common-tests 및 사건 고정 운영 항목은 범용화 여부 재평가.
4. 업무 전용 51개(실제 집계는 위 표 기준)는 공통 하위 함수 추출 가능성만 검토. 격리·사건별 항목은 삭제 후보가 아니라 일반 호출 제외 후보.

다음: P1 소스 함수·입출력·실제 영수증·테스트 대조, PowerShell/CMD 및 기타 코드 분류, 로컬 미등록 자산 조사. 상위 0/6 완료, 1번 진행 중.
