# #8072 출처 및 재사용 계약 R1

대상 게시 이슈 #8074. 아래는 공식 출처 계약이며 현재 운영 값 인증 결과가 아니다. 실제 adapter의 반환 필드 및 설치 호환성은 후속 확인한다.

| 항목 | 공식 출처 / 재사용 |
|---|---|
| 1,4 | 기존 허용 저장소 정책 + monitor-repository-reader.repositorySnapshot; 저장소 신원 및 main ref |
| 2,3 | 게시자 관측 시각 및 필드별 유효성; 기존 값과 분리 |
| 5 | controller-operating-audit-readonly 및 실제 설치 manifest/영수증 |
| 6,7 | Writer A/B 각 실제 운영 source 원장 및 인증 영수증; writer-b-execution-routes.md |
| 8 | Native core-status 및 immutable-core-release.md; 선택/실행/설치 pin 분리 |
| 9 | 각 구성요소의 인증 설치 이력 및 이전 정상본; 승인 후보와 구분 |
| 10–14 | 동일 저장소·계보의 GitHub compare 및 고정 source; overlay는 실제 파일 증거가 없으면 UNKNOWN/N/A; 파일 목록 절단 금지 |
| 15,16 | 해당 설치 영수증 및 연결된 사후검사 원본; controller-operation-runbook.md |
| 17,18,19 | 실제 보호 원장, 설치 manifest/파일 해시, 해당 버전의 검증 결과; 정적 문서만으로 PASS 금지 |
| 20,21 | #8053 공식 요청 인벤토리 + 실제 설치/복구 원장; 완전성 확인 전 UNKNOWN |
| 22 | shared-resource-release-readonly 및 실제 lease; #68 조정 원장은 보조 |
| 23 | #1743 공식 장애 원장 및 현재 관측; 과거 장애와 분리 |
| 24 | 현행 공통 정책 및 인증된 활성 제한 |
| 25 | process-inventory-readonly, process-service-task-inventory-readonly, 기존 Runner 상태 증거; 범위별 판정 |
| 26,27 | main pin의 AGENTS.md, docs/GENERAL_CHAT_START.md, docs/PC_AUTOMATION_STANDARD.md 및 관련 정본 |
| 28 | config/operations.json + 실제 설치 allowlist; 등록과 실행 가능 구분 |
| 29 | skills/SKILL_INDEX.json + 현행 설치 호환 및 증거 등급 |
| 30,31 | 기존 controller-operation-runbook.md, 공식 결과 회수 계약, 인증 원장 참조; 비공개 내용 미게시 |

#7057 reader 재사용. CAS storage는 inventory/attempts/receipts 전용 Git commit CAS이며 Issue 본문 CAS가 아니다. 영수증 bindReobservedReceipt는 Gmail 재관측 연결만 지원하고 productionAuthenticated=false이므로 운영 설치 인증에 사용하지 않는다. #8053의 OPEN/CLOSED/ALL 완전성 구현은 원담당 유지. 신규 권한, 예약, PC 실행, 원장 변경 없음.

초기 구현은 31개 고정 필드, 검증된 adapter 입력, stale/unknown 보존, 결정적 해시 및 게시 변경 판단의 순수 모듈이다. 실제 수집 adapter와 단일 게시자/재조회, 시각·역전 보호, 권한 검증은 별도 단계. 저장소 접근 정책과 원본 인증은 호출자가 기존 계약으로 확정해야 한다.
