# ZGMINI GitHub 전수조사 및 운영 정상화 지시서 — 2026-11-29
R6.1 및 최신 main AGENTS.md, docs/PC_AUTOMATION_STANDARD.md, GENERAL_CHAT_START/PREWORK와 담당자 권한 문서를 우선한다. 기존 승인·완료 증거 계승. 이 문서는 신규 권한이나 운영 승인 자체가 아니다.
## 대상과 책임
두 저장소 ansqhd5774-Choi/zgmini-pc-control 및 zgmini.
- 총괄: codex/controller-ops-lessons-20261105 — 공통 계약, 공유 자원, 운영 검증.
- 자동화: codex/pc-automation-process-improvement-20261119 — 전환기 및 CI 공통 결함.
- 워크플로우: codex/workflow-lifecycle-manager-20261128 — 실행 구조 및 API 효율.
- 이슈: codex/issues-lifecycle-manager-20261118 — #4135, Issue/PR 및 결과 회수.
실제 동일 파일 변경만 단일 책임으로 직렬화. 독립 작업 병렬 진행. 담당 브랜치 변경은 해당 담당자가 수행하며 이 문서만으로 타 담당자 수신을 주장하지 않는다.
## 실행 단계 및 관리 가중치
1. 전수조사 10%: 양쪽 저장소 전체 페이지 Issue/PR/브랜치/Workflow/Actions/승인/대기열/영수증 조사. 중복 제거, 최신 SHA와 실제 상태 연결. DONE/RUNNING/READY/BLOCKED/STATE_UNKNOWN/DEFERRED/SUPERSEDED 분류. 조회 상한을 전체 건수로 간주하지 않는다.
2. #4135 30%: #4543 병합 및 기존 승인 4파일·manifest, 신규 B 단회 승인 계승. 준비 브랜치 codex/writer-b-4135-successor-2-prepare-20261129 및 요청 49428fe3-8667-4589-b1a2-8a067dfb536e 미소진 여부 확인. #4463/#4535 소비 요청 재실행 금지. native-policy-install.mjs, native-policy-successor-owner.mjs, native-publisher-entry.mjs, NATIVE_WRITER_B_SUCCESSOR_POLICY_SWAP_V2.ps1 및 기존 시험 검토. 직전 활성 Scope/Proof/Receipt 연결, 승인 불변, 소비 원장, 실제 설치 효과 유무, Receiver Run/Job/Artifact, 양쪽 호스트 CAS/ACL/Claim, lease/백업/복구 검증. 과거 drift 세부 원인 미입증 유지. 최초/두 번째 전환, 중복/변조/불일치/불명확 효과 차단, 교체 실패 원복, 중단 복구, Windows Git 격리 및 정상 경로 회귀시험. Source/C996/Secret/Windows 시험 후 병합. 최종 control pin 연결, 정규 Owner 경로 실제 preimage 재조회, Scope 설치 및 영수증 회수/게시/readback, Proof 설치, Publisher→Receiver 단회 실행. JSON/TXT·실행 SHA·4파일 SHA256·Config·Core·lease·데이터 보존 확인 후 종결.
3. CI/보안 20%: #4560, #4539, #4549, #4558, #4559, #4488, #4540, #4557, #4556 최신 상태 확인. Run/Attempt/Workflow/Job/Step/SHA/실제 오류/원인/수정/재검증 연결. 소스/시험/pin/권한/보안/Runner/API/취소 구분. 보안 검사·assertion 우회 금지. 최신 관련 SHA 통과.
4. Workflow 15%: 양쪽 전체 Workflow trigger/path/concurrency/cancel/permissions/Runner/timeout/API pagination/artifact/intake 조사. 독립 요청 전역 잠금 제거, 실제 공유 자원 보호, 동일 effect 중복 방지, Writer B와 PC Failure Intake 원장 중복 검토, 페이지 비용 및 Private Runner 실제 호출량 비교, polling 감소. 정상 경로 회귀 검증.
5. Issue/PR 10%: 최신 OPEN 우선, 후속 계승·과거 실패·소비 요청 구분. 실제 해결 증거와 최신 HEAD CI 연결 후 종결. 기록 삭제 금지. 병합과 운영 적용 구분.
6. Controller/운영 10%: #68 대기열, 실제 설치 SHA, 승인 manifest, lease, 독립 유지보수기, 백업/복구, 운영/격리 구분. #4356 기존 성공 보존. Runner, A/B 경로, 예약 등록/활성/실행, 결과 회수, 저장/게시 계약 확인. RDC 사용 금지.
7. 통합 검증 5%: main/설치/CI/실행/해시/예약/checkpoint 및 관련 DB·공개 API/UI 대조. 요청 범위 밖 완료조건 추가 금지.
## 실행 및 보고
기존 유효 증거 재사용, 동일 조사 반복 금지. 승인 없는 운영 변경, 소비 요청 재실행, 안전 검사 우회, DB 초기화, 임의 DNS/배포, 불필요한 신규 실행기 금지. 실제 차단만 분리하고 독립 작업 계속. 각 작업 시작/종료 진행률은 증거 있는 세부 단계 기준으로 산정하며 가중치는 관리용이다. 변경 Commit/PR/Run/영수증, 실제 검증, 직접 차단, 다음 필수 실행만 보고. 계획/문서/CI 자체를 운영 완료로 취급하지 않는다.
진행 원장: ZGMINI_NORMALIZATION_LEDGER_20261129.md (동일 디렉터리).
