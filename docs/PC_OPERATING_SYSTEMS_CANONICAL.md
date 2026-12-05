## 최우선 조회·반환 규칙 — 2026-12-04

**모든 담당자·신규 대화는 첫 Issue/원장 조회 전에 이 규칙부터 적용한다.** `#issuecomment-<ID>`는 인증 REST `GET /repos/{owner}/{repo}/issues/comments/{ID}`로 해당 댓글만 읽는다. 일반 업무에서 공용 #68 전체 댓글/전체 스레드 조회(`fetch_issue_comments` 포함)를 금지한다. ID 미상은 자기 Issue/requestId·직접 링크부터 찾고 필요한 페이지를 제한 조회한 뒤 대화에 반환하기 전에 관련 필드만 선별한다. 지침/코드/로그도 필요한 구간만 조회한다. 전수조사가 실제 필요한 경우 페이지별 확인·중복 제거·누락 검증을 유지하되 전체 원문을 대화에 넣지 않는다. 마지막 유효 증거를 재사용하고 새 요청/회신에 정확한 직접 링크를 남긴다. 기존 인증·권한·안전·증거 보존은 유지하며 새 실행 Gate를 만들지 않는다. [상세 공통 정본](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/PC_AUTOMATION_STANDARD.md#조회출력대화-인계의-범위-관리) · [#5688](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5688).

# ZGMINI 단일 운영 PC — 장비·프로세스·실행·복구 정본

2026-12-03 KST. [단일 PC 전환](operations/single-operating-pc.md), [공통 작업 표준](PC_AUTOMATION_STANDARD.md) 및 [AGENTS.md](../AGENTS.md)의 현행 계약을 적용한다. 관측 시점의 상태와 실행 계약은 구분한다.

**2026-12-05 #5900:** 단일 운영 PC·기존 6 Runner·Task·공유 DB를 유지하며 Core 버전별 독립 worktree를 사용한다. [Native Core 운영 정본](operations/immutable-core-release.md)의 선택/실행 pin/독립 B/복원 계약을 적용하고 이를 물리 PC 증설 또는 공유 DB 동시 Core 실행으로 해석하지 않는다.

## 현행 호스트와 실행 경계
- 운영 호스트 `PC` / `E:\ZGmini` 한 대, 기존 ZGMINI 운영 Runner 6개 및 동일 PC의 독립 Watchdog·Maintenance Receiver를 사용한다. 인계 메타데이터는 seat-06. 프로세스·폴더·workspace·lease·업무별 권한 분리는 유지한다. 별도 물리 격리 PC와 Runner 등록, 두 호스트 전용 설치 패킷 및 Private PR Publisher/CI는 폐기됐다. [12/01 실제 전환 영수증](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7285807177). 폐기 PC 자체의 Windows 서비스/파일 제거까지 확인한 것은 아니다.
- 프로젝트 `E:\ZGmini\projects\`, 데이터 `E:\ZGmini\data\`, Writer `E:\ZGmini\data\pc-writer\`, Node `E:\ZGmini\runtime\node.exe`는 기본 경로이며 실제 설치·config·등록 원장이 우선한다. TEMP·junction과 운영 source·지속 데이터·백업을 구분한다.
- 공통 인계/CI는 운영 효과와 구분한다. Public Hosted source CI를 물리 격리 PC로 오인하지 않는다. 원자료·비밀정보·민감 결과는 공개 저장소로 전송하지 않는다.
- Runner/프로세스 수와 현재 실행 SHA·Task·lease·PID·메모리·네트워크 상태는 필요한 대상의 현재 원본 조회로 확인한다. 전체 Listener 수나 2026-11-12 관측값을 현재 전용 좌석 또는 현재 상태로 복사하지 않는다.

## 현행 실행 절차
| 업무 | 기존 정규 경로 |
| --- | --- |
| 지원되는 독립 A/B/C 조회·실행 | [독립 Controller 계약](operations/independent-controller-abc.md), [독립 Watchdog/복구](operations/independent-recovery-lanes.md) |
| 기존 등록 A급 | 해당 정상 `pc-job` Issue/schema/operation → 고정 Runner → 원본 결과 |
| Writer B·공유 설치 | 기존 정확 manifest/파일 해시, 현재 preimage CAS, lease, 단회 Claim, 백업/복구; [운영 Runbook](operations/controller-operation-runbook.md) |
| Controller 자체 갱신·복구 | 독립 유지보수기·등록된 인증 경로. 일반 Runner가 실행 중인 자기 Controller를 교체하지 않는다. |
| 인계·공통 장애 | 기존 등록 Handoff Workflow의 메타데이터 처리·원본 결과 회신. 후보·ACK는 다른 대화 실행/수신이 아님. |

[Owner 정책](operations/owner-approval-policy.md)에 따라 일반 코드·PR·Issue·A/B는 별도 Owner 승인 없이 진행하며 실제 조건부 보안·권한·고위험 효과는 별도 판단한다. 이슈/PR 담당자는 자기 인수 업무와 공통 병목을 해결하고 타 기능 담당자의 원본 요청·Claim·승인 범위를 보존한다. [역할 정본](https://github.com/ansqhd5774-Choi/zgmini/blob/main/docs/REPOSITORY_ROLES.md). Remote Desktop Commander·유료 도구·임의 shell/SQL·허용목록 우회 금지.

## 실제 상태·복구 증거
- [단일 PC 읽기 Run 46469750080](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46469750080) 및 [관제 Run 46469292449](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46469292449)은 12/01 전환의 실제 관측이다.
- [12/03 독립 복구 실증](operations/independent-recovery-lanes.md) 및 [#5248 종결 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5248#issuecomment-7359669871)는 기존 실행 경로를 재사용할 근거이며 현재 설치 전체의 영구 HEALTHY 보증이 아니다.
- [운영 Runbook](operations/controller-operation-runbook.md)과 [GitHub 기능별 대체 경로](operations/github-capability-fallback.md)를 사용한다. 조회 수단의 실패를 호스트 OFFLINE이나 Runtime 실패로 오인하지 않는다. 원본 requestId/Claim/checkpoint/영수증을 확인하고 결과 불명 쓰기는 재제출하지 않는다. 실제 공유 자원 충돌만 직렬화한다.
- [PC 호스트 인벤토리](PC_HOST_INVENTORY_READONLY.md), [프로세스 인벤토리](PC_PROCESS_INVENTORY_READONLY.md)의 과거 스냅샷·설치 이력은 해당 시점의 증거다. 실제 현행 operation/schema 및 단일 PC 기준을 적용하고 폐기된 호스트/Runner 조회를 추가 선행조건으로 요구하지 않는다.

## 역사 보존
[개정 전 두 물리 PC 장비·프로세스·실행·복구 정본 (불변 원문)](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/5795ccbffc8632f09438467bae45d24a7bd1e7d5/docs/PC_OPERATING_SYSTEMS_CANONICAL.md). 2026-11-12 JSON 프로필, PID·프로세스 수, Task 목록, 실제 Issue/Run/파일 위치, 미확인 범위 및 11/18 역할 기록을 그대로 보존한다. 해당 과거 실행 절차와 물리 격리 호스트는 현행 작업 지시가 아니다.
