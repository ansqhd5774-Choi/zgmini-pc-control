# #7080 관련 Issue / PR 전수조사 원장 — 2026-12-16 KST

상태: 개발·운영 DONE; 정리 조사 PARTIAL. 검색 결과 목록화와 직접 종료는 별개이다. 본 문서는 #7080의 기존 최종 완료 원장을 대체하지 않는다.

## 범위 및 증거
- #7080 댓글 75건, Main 실행계획 blob 41d7321bc361de30b09c37f29cc7062037f6b101에서 4자리 참조 번호 114개 추출.
- GitHub issue/PR 검색 각각 `"7080"`, `cline created:2026-12-13..2026-12-16`; 중복 제거 후 issue 78건 / PR 58건. 검색은 후보 집합이며 저장소 전체 또는 모든 CI 원인 검증을 의미하지 않는다.
- 직접 정리 완료 12건: #7264, #7309, #7317, #7322, #7336, #7489, #7492, #7497, #7502, #7505, #7506, #7507. 선행 #7077/#7078 추가 종결. 원본 terminal 증거 및 개별 종료 댓글 보존. #7502는 증거 INCOMPLETE 상태를 유지한다.
- #7051 원래 실패 원인 미확정; Host 진단 누락 수정 완료. #7057/#7085 및 다른 담당 작업은 임의 종료하지 않는다. CI 실패 관측은 동일 단계명만으로 병합/종료하지 않는다.
- 실제 SDK abort production expiry UNVERIFIED 유지. 새 실행/설치/예약 없음.

## Issue 검색 후보 (78)
| Issue | 제목 | 조회 상태 | 분류 |
|---|---|---|---|
| [#6846](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846) | [프로세스 총괄] 12/11 22:47 운영 이상 징후 5개 통합 조사 및 개선 | closed | 독립 업무 |
| [#7051](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7051) | pc-job | open | 선행 증거 |
| [#7057](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7057) | [Cline 운영 개선] 자동 감시 신뢰성·결과 무결성·통합 회귀 점검 | open | 독립 업무 |
| [#7077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7077) | pc-controller-update | closed | 선행 증거 |
| [#7078](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7078) | PC Update pc-update-33c0a50d-4baa-49ab-8d77-c5a9a35d8a06 postcheck | closed | 선행 증거 |
| [#7080](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7080) | [Cline 개발 개선] 요청·실행 능력 정합화 및 불필요한 재작업 제거 | closed | #7080 검색 후보 |
| [#7084](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7084) | [개발 운영 장애] #2258 직접 구현 지시 후 핵심 작업 미실행 및 반복 보고 | open | 독립 업무 |
| [#7088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7088) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49109875343 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7092](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7092) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49110176225 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7194](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7194) | pc-job | closed | #7080 검색 후보 |
| [#7195](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7195) | pc-job | closed | #7080 검색 후보 |
| [#7196](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7196) | pc-job | closed | #7080 검색 후보 |
| [#7197](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7197) | pc-job | closed | #7080 검색 후보 |
| [#7201](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7201) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49242694378 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7208](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7208) | pc-job | closed | #7080 검색 후보 |
| [#7212](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7212) | pc-job | closed | #7080 검색 후보 |
| [#7219](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7219) | pc-job | closed | #7080 검색 후보 |
| [#7223](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7223) | pc-controller-update | closed | #7080 검색 후보 |
| [#7231](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7231) | pc-controller-update | closed | #7080 검색 후보 |
| [#7241](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7241) | pc-controller-update | closed | #7080 검색 후보 |
| [#7247](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7247) | pc-controller-update | closed | #7080 검색 후보 |
| [#7260](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7260) | pc-controller-update | closed | #7080 검색 후보 |
| [#7264](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7264) | pc-controller-update | closed | #7080 검색 후보 |
| [#7267](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7267) | PC Update pc-update-70800000-0000-4000-8000-202612140008 postcheck | closed | #7080 검색 후보 |
| [#7270](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7270) | pc-job | closed | #7080 검색 후보 |
| [#7271](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7271) | pc-job | closed | #7080 검색 후보 |
| [#7281](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7281) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49263562918 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7283) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49263908054 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7284](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7284) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49263951867 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7285](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7285) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49263969941 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7309](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7309) | pc-controller-update | closed | #7080 검색 후보 |
| [#7317](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7317) | pc-controller-update | closed | #7080 검색 후보 |
| [#7322](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7322) | pc-controller-update | closed | #7080 검색 후보 |
| [#7336](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7336) | pc-controller-update | closed | #7080 검색 후보 |
| [#7339](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7339) | pc-job | closed | #7080 검색 후보 |
| [#7340](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7340) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49277483994 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7360](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7360) | pc-controller-update | closed | #7080 검색 후보 |
| [#7363](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7363) | PC Update pc-update-70800000-0000-4000-8000-202612140015 postcheck | closed | #7080 검색 후보 |
| [#7364](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7364) | pc-job | closed | #7080 검색 후보 |
| [#7372](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7372) | [Cline] Reject malformed JavaScript in stored proposal validation | closed | #7080 검색 후보 |
| [#7381](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7381) | pc-controller-update | closed | #7080 검색 후보 |
| [#7383](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7383) | PC Update pc-update-70800000-0000-4000-8000-202612140016 postcheck | closed | #7080 검색 후보 |
| [#7385](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7385) | pc-job | closed | #7080 검색 후보 |
| [#7393](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7393) | [Cline] Enforce SDK run deadline and verified Agent abort | closed | #7080 검색 후보 |
| [#7399](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7399) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49311526243 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7401](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7401) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49311536741 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7406](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7406) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49311758124 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7408](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7408) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49312405818 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7409](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7409) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49312705296 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7412](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7412) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49313156078 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7415](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7415) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49314133449 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7416](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7416) | pc-job | closed | #7080 검색 후보 |
| [#7425](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7425) | pc-job | closed | #7080 검색 후보 |
| [#7428](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7428) | [Cline] Read Ollama provider timeout without exposing provider settings | closed | #7080 검색 후보 |
| [#7439](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7439) | pc-controller-update | closed | #7080 검색 후보 |
| [#7440](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7440) | PC Update pc-update-70800000-0000-4000-8000-202612150001 postcheck | closed | #7080 검색 후보 |
| [#7441](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7441) | pc-independent-job | closed | #7080 검색 후보 |
| [#7457](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7457) | pc-controller-update | closed | #7080 검색 후보 |
| [#7468](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7468) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49331788878 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7470](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7470) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49332064574 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7489](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7489) | pc-controller-update | closed | #7080 검색 후보 |
| [#7492](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7492) | pc-controller-update | closed | #7080 검색 후보 |
| [#7497](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7497) | pc-controller-update | closed | #7080 검색 후보 |
| [#7500](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7500) | pc-independent-job | closed | #7080 검색 후보 |
| [#7502](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7502) | pc-independent-job | closed | #7080 검색 후보 |
| [#7505](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7505) | pc-controller-update | closed | #7080 검색 후보 |
| [#7506](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7506) | pc-independent-job | closed | #7080 검색 후보 |
| [#7507](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7507) | PC Update pc-update-70800000-0000-4000-8000-202612150006 postcheck | closed | #7080 검색 후보 |
| [#7526](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7526) | pc-job | closed | #7080 검색 후보 |
| [#7541](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7541) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49473469476 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7566](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7566) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49488985290 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7567](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7567) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49489058882 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7568](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7568) | [CI] Intake focused regression / regression / Run Cline development capability and compatibility regression / Run 49489085158 Attempt 1 | open | CI 개별 원인 확인 필요 |
| [#7612](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7612) | pc-independent-job | closed | #7080 검색 후보 |
| [#7616](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7616) | pc-independent-job | closed | #7080 검색 후보 |
| [#7618](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7618) | pc-controller-update | closed | #7080 검색 후보 |
| [#7619](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7619) | PC Update pc-update-70800000-0000-4000-8000-202612160001 postcheck | closed | #7080 검색 후보 |
| [#7620](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7620) | pc-independent-job | closed | #7080 검색 후보 |

## PR 검색 후보 (58)
| PR | 제목 | 조회 상태 | 분류 |
|---|---|---|---|
| [#7073](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7073) | fix(cline): Host 하위 실패 원인을 기술 결과로 보존 | closed / merged | 선행 |
| [#7076](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7076) | chore(cline): Host 실패 진단의 운영 설치 명세 고정 | closed / merged | 선행 |
| [#7079](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7079) | chore(cline): 설치 완료 Controller의 독립 런타임 참조 갱신 | closed / merged | 선행 |
| [#7082](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7082) | #7080 Cline development capability alignment | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7085](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7085) | [#7057] Cline process bottleneck diagnostics and regression | open / not merged | 별도/참조 |
| [#7107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7107) | docs(#7080): refresh merged Cline capability status and runtime handoff | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7109](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7109) | [공통 스킬 개선] 조사 자산 증분 색인 및 체크포인트 재개 | closed / not merged | 별도/참조 |
| [#7129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7129) | [WIP #7109] Incremental survey index and resumable checkpoint core | closed / merged | 별도/참조 |
| [#7189](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7189) | [#7080] Approve exact Cline runtime selective overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7200](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7200) | [Cline] Bind Ollama provider timeout to SDK capability budget | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7215](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7215) | [Cline] Selective install target for Ollama provider timeout fix | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7220](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7220) | fix(cline): expose target Ollama model presence without names | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7222](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7222) | ops(cline): pin read-only Ollama target-model diagnostic overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7228) | ops(cline): correct Ollama diagnostic selective install postcheck | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7240](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7240) | fix(cline): pin immutable selective overlay branch | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7244](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7244) | ops(cline): approve SDK timeout overlay from installed Controller | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7259](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7259) | ops(cline): pin complete Cline runtime overlay from installed SHA | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7263](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7263) | fix(cline): correct selective B allow-file fingerprint | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7275](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7275) | [Draft] Cline 요청·실행 능력 정합화 | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7280](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7280) | [Cline] Bind Ollama response timeout through SDK Gateway | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7300](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7300) | [Cline] Pin exact Gateway SDK Controller overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7305](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7305) | [Cline] Pin Gateway SDK Controller overlay for installed f7bbc preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7310) | [SUPERSEDED] #6846 R8 overlay — already present in installed Controller #7521 | closed / not merged | 별도/참조 |
| [#7313](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7313) | [Cline] Pin single-parent Gateway Controller overlay for f7bbc | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7327) | [Cline] Re-pin Gateway Controller overlay to installed d4f3 preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7334](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7334) | [Cline] Re-pin Gateway overlay to installed 108df preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7338](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7338) | [Cline] Keep Gateway failure codes compatible with installed Controller | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7343](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7343) | [Cline] Pin compatible Gateway overlay to exact 108df preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7357](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7357) | [#7080] Pin Cline Gateway overlay to exact installed 8e14 preimage | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7358](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7358) | [#7080] Pin Cline Gateway overlay to exact installed 6904 preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7366](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7366) | [#7080] Add exact approval manifest for live Cline V2 proposal | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7374](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7374) | [#7372] Reject malformed JavaScript modules in Cline proposals | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7377](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7377) | [#7372] Pin syntax-validation Controller overlay to installed 90fe preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7386](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7386) | [#7080] Approve corrected exact V2 Cline proposal request | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7395](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7395) | [#7393] Enforce SDK run deadline with bounded Agent abort | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7417](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7417) | [#7080] Approve bounded single-test V2 Cline proposal | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7431](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7431) | [#7428] Read Ollama provider timeout as sanitized evidence | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7435](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7435) | [#7428] Pin Ollama provider timeout diagnostic to installed af660 preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7447](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7447) | [#7080] Preserve bounded Cline SDK execution stage on Host timeout | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7451](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7451) | [#7080] Preserve bounded Cline SDK execution stage on Host timeout | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7455](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7455) | [#7080] Pin selective Controller stage-diagnostic overlay for 7f97 preimage | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7461](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7461) | [#7080] Pin one-commit six-file Cline stage-diagnostic overlay for 7f97 preimage | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7465](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7465) | [#7080] Verify Cline Host timeout stage capture | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7478](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7478) | [#7080] Pin selective Cline Host stage diagnostic overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7483](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7483) | [#7080] Correct Cline overlay manifest fingerprint | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7487](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7487) | [#7080] Correct Cline stage-diagnostic B manifest fingerprint | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7491](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7491) | [#7080] Pin direct-preimage Cline stage-diagnostic overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7496](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7496) | [#7080] Approve minimal Cline stage-diagnostic overlay | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7501](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7501) | [#7080] Correct Cline overlay file SHA-256 manifest pins | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7523](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7523) | [#7080] Correct minimal Cline overlay file SHA-256 pins | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7527](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7527) | [#7080] Approve single Cline proposal smoke test | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7531](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7531) | fix(#2258): safely expose preserved early Writer failure evidence | closed / merged | 별도/참조 |
| [#7605](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7605) | [#7393] Add bounded SDK run deadline and verified Agent abort | closed / not merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7610](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7610) | [#7393] Add SDK run deadline and verified Agent abort | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7613](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7613) | [#7080] Install bounded Cline SDK abort handling | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7614](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7614) | [docs #7080] Reconcile Cline capability status, progress ledger and remaining work | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7617](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7617) | [#7080] Pin five-file SDK abort Controller update | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |
| [#7621](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7621) | [docs #7080] Final completion ledger and pilot handoff | closed / merged | 후보; 개별 CI/대체 관계 확인 범위 별도 |

## 검색 외 원장 참조 (27)
| 번호 | 개별 조회 결과 / 관계 |
|---|---|
| [#6568](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6568) | closed; 선행 프로젝트 |
| [#6677](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6677) | closed; #6568 고정 통신 |
| [#7106](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7106) | open; #2292 |
| [#7172](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7172) | open; #2258 |
| [#7246](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7246) | open; #2292 |
| [#7278](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7278) | open; #2258 |
| [#7297](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7297) | open; #2258 |
| [#7301](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7301) | closed; #1883 |
| [#7302](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7302) | open; #2258 |
| [#7318](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7318) | open; 별도 설치 |
| [#7320](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7320) | open; #7318 사후검증 |
| [#7328](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7328) | open; 별도 설치 |
| [#7329](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7329) | open; 별도 설치 |
| [#7330](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7330) | open; 별도 진단 |
| [#7331](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7331) | open; #7328 사후검증 |
| [#7344](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7344) | open; #1883/#2292 |
| [#7349](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7349) | open; #2258 |
| [#7351](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7351) | open; #1883 |
| [#7353](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7353) | open; #2258 |
| [#7355](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7355) | open; #1883 |
| [#7413](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7413) | open; #2258 |
| [#7426](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7426) | open; #1883 |
| [#7432](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7432) | open; #2258 |
| [#7434](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7434) | open; #1883 |
| [#7446](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7446) | open; #1883 |
| [#7534](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7534) | open; 별도 설치 |
| [#7535](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7535) | open; #7534 사후검증 |

## 별도 저장소
- [zgmini PR #2310](https://github.com/ansqhd5774-Choi/zgmini/pull/2310): merged=true, merge SHA c5a5b0379172cb50866b0ca8d17e0773d153787a; 실제 proposal 적용 범위. 기존 최종 완료 원장의 Main CI 증거 유지.

## 남은 조사
- 검색 후보의 CI 관측별 HEAD/실패 로그 및 수정 근거 대조. #7088은 원장에 기록된 SDK integrity pin 실패 Run 49109875343과 연결; 다른 Run은 각각 확인.
- PR별 직접 관련/선행/독립 범위와 미병합 종료의 대체 PR 정확히 연결; 기존 CI 증거 재사용. 현재 조회된 merged 여부는 개별 CI PASS를 의미하지 않는다.
- #7051의 과거 업무 실패와 후속 진단 개선 분리; 다른 담당자의 원래 업무 요청은 임의 종료하지 않음.
- 검색 외 참조 관계와 신규 검색 후보의 누락 여부 최종 대조. 최종 원장 갱신·PR 병합 후 정리 완료 판정.

## 2026-12-16 후속 개별 대조

### 미병합 직접 관련 PR 7건
| PR | 대체 관계 |
|---|---|
| [#7215](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7215) | 최종 #7618 설치로 대체; 종료 댓글 7740387249 |
| [#7275](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7275) | #7280 / #7300; 종료 댓글 7695978402 |
| [#7357](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7357) | #7353 installed preimage 변경; #7358 후속; PR body |
| [#7395](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7395) | #7605 → #7610; 종료 댓글 7736688498 |
| [#7447](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7447) | #7451; 상위 원장 댓글 7704912329 |
| [#7461](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7461) | 최종 #7618 설치로 대체; 종료 댓글 7740385053 |
| [#7605](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7605) | #7610; 종료 댓글 7736793626 |

### CI 관측 21건 원본 Job 로그 회수
모든 행은 개별 Job 로그의 관측된 실패 조건이다. 유사한 메시지만으로 모든 근본 원인이나 해당 작업 소유권이 같다고 단정하지 않는다. 숫자는 해당 로그의 실패 집계이며 여러 suite가 있는 경우 별도 표기. 원래 실패는 보존한다.
| Issue | Job | 관측 실패 |
|---|---|---|
| [#7088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7088) | 151066917408 | Public Intake assertions + Cline 81 failures; prior ledger SDK pin mismatch; composite |
| [#7092](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7092) | 151067872860 | Public Intake assertions + Cline 2 failures |
| [#7201](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7201) | 151492825413 | DEV_APPROVAL_SDK_UNVERIFIED / SDK_HASH_MISMATCH; 79 |
| [#7281](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7281) | 151563405613 | Gateway/fake Agent/transcript assertion; 26 |
| [#7283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7283) | 151564580439 | Gateway/fake Agent/transcript assertion; 26 |
| [#7284](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7284) | 151564731502 | private delivery assertion; 17 |
| [#7285](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7285) | 151564792561 | deliveryFixture is not defined; 18 |
| [#7340](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7340) | 151611331992 | DEV_APPROVAL_SDK_UNVERIFIED; 79 |
| [#7399](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7399) | 151730083968 | core-source-context.mjs:132 invalid regex flags; 3/11/2 in separate suites; other-owner source not assigned |
| [#7401](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7401) | 151730119953 | DEV_APPROVAL_SDK_UNVERIFIED; 80 |
| [#7406](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7406) | 151730904854 | DEV_APPROVAL_SDK_UNVERIFIED; 80 |
| [#7408](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7408) | 151733211382 | DEV_APPROVAL_SDK_UNVERIFIED; 80 |
| [#7409](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7409) | 151734289617 | DEV_APPROVAL_SDK_UNVERIFIED; 81 |
| [#7412](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7412) | 151735862861 | Public Intake EVIDENCE_MISSING vs OBSERVED_ONLY; 18/27 separate suites |
| [#7415](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7415) | 151739376063 | Public Intake assertion; 18/81 separate suites; #7395 head |
| [#7468](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7468) | 151802683250 | Host lastStage undefined vs SDK_AGENT_RUN_STARTED; 1; #7465 fixture ordering correction |
| [#7470](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7470) | 151803666343 | Host lastStage undefined vs SDK_AGENT_RUN_STARTED; 1; #7465 fixture ordering correction |
| [#7541](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7541) | 152299296771 | SyntaxError invalid or unexpected token; four test modules fail |
| [#7566](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7566) | 152350660156 | public cause stage undefined vs DEVELOPMENT_HOST; 1 |
| [#7567](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7567) | 152350905909 | public cause stage undefined vs DEVELOPMENT_HOST; 1 |
| [#7568](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7568) | 152350994386 | public cause stage undefined vs DEVELOPMENT_HOST; 1 |

최종 Main [Run 49553048620](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49553048620) Job 152572178549 직접 로그: exact approval, host technical cause, real pinned SDK fake Agent, private transport, bounded stderr stage 각각 TAP PASS; Cline 274 tests, fail 0. #7468/#7470은 #7465 fixture ordering 수정 및 Run 49332359334 PASS 기록과 대조. 나머지 과거 HEAD별 개별 소유권/복합 원인은 아직 완전 확정하지 않음. CI 관측 이슈 자체를 현재 장애 또는 과거 PASS로 변환하지 않는다.
