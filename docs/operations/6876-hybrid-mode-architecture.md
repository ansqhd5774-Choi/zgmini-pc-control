# #6876 Hybrid Archive Architecture — Native Duplicate Retirement, Legacy Preservation

상태: 설계 후보 / 운영 승인 아님
기준일: 2026-12-12
범위: #6876 only. #2269/R38/R33/R31 및 Native Core의 수집·계산·발행 소유권은 변경하지 않는다.

## 1. 목적과 결정 원칙

목표는 Legacy와 Native를 모두 일괄 폐기하거나, 모든 경로에 동일한 handoff를 강제하는 것이 아니다.

- Native Core가 동일 실행에서 수행한 필수 수집·Writer·Publication이 확인된 경우에만 뒤따르는 중복 Archive 작업을 RETIRED/SUPERSEDED로 분류한다.
- Legacy 모드에서는 기존 Archive 기능과 원본 복구 경로를 보존한다. Legacy 경로가 승인·동일 실행 증거를 충족하지 않으면 성공으로 위장하지 않고 명시적으로 BLOCKED/UNKNOWN을 반환한다.
- 판정 불가·부분 실행·실패·증거 불일치는 실패/UNKNOWN이다. 종료 코드 0으로 바꾸거나 LOCAL_STORED/PUBLISHED로 가장하지 않는다.
- V3 원본, Task XML, VBS, 설정, 기존 DB/D1 데이터, 역사적 승인 및 checked-history 자료는 별도 승인 없이는 변경하지 않는다.

## 2. 근거가 확정된 사실과 미확정 사항

확정된 R3 Windows 실행 근거:
- Legacy checkout HEAD와 config.source는 72e78ff9fa311840b573973198db2a48fdda76ad로 일치한다.
- 선택·실행된 Native source는 477ef911035099844d1524ea223adaef9bb7ba1b.
- Native request/activation ID는 22720000-6912-4e7c-9a51-202612120007, manifest SHA256은 6d81588d54c3fc59faaac3b1812dd2abc34da79130b131e728956f4241331664.
- Core completed receipt의 coreCheckoutSourceSha, native execution source, runId, native-origin 증명, Core Cycle ID가 Writer 및 Publication 결과와 연결됐다.
- 확인된 예시 실행의 collection은 COMPLETE; 앞선 실행 증거에는 PARTIAL도 존재한다. PARTIAL 자체를 전역 차단 조건으로 만들지 않는다. 다만 해당 실행에 필수로 지정된 기능별 publication evidence가 없으면 retirement를 허용하지 않는다.
- 기존 V3는 단일 APPROVED literal을 Legacy HEAD/config 및 Native ledger source에 함께 적용하는 pin-only 계약이다. 현재의 올바른 Legacy/Native source 분리에 단일 literal을 적용할 수 없다.
- V3 원본 SHA256 894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3 및 원본 Git blob은 보존 대상이다.

미확정:
- 현재 72e78ff의 31개 후속 Writer-B 커밋은 단일 부모·정확한 commit subject까지 검사했지만, 이것만으로 각 overlay의 승인 manifest와 실제 변경 파일의 승인 범위가 완전히 증명된 것은 아니다.
- Legacy restore가 실제로 사용하는 모든 승인된 commit/manifest와 실행 완료 형식은 별도로 확인해야 한다.
- 기존 Archive의 CNN/composite/checked-history effect 중 Native가 대체하지 않는 Legacy-only 책임이 남아 있는지 소비자별로 분류해야 한다.
- #6876 R19-C의 256-entry handoff는 약 128 producer/consumer 쌍 이후 포화 가능성이 있고, 자동 정리 권한은 아직 승인되지 않았다.

### 실행 모드 정규화 주의

실제 Core 완료 기록에는 실행 모드를 직접 나타내는 executionMode 필드가 없다. Core 완료 보고서는 lane, status, coreCheckoutSourceSha, coreCycleId, coreProcessPid/coreParentPid, Task Engine origin, coreCycleStartedAt/at, producer hashes 및 선택적인 coreReleaseExecution을 기록한다. Native는 coreReleaseExecution.schema=ZGMINI_CORE_RELEASE_EXECUTION_V1, 중첩 coreRelease.{source,requestId,manifestSha256,activationId}, nativeOriginVerified, runId와 같은 실행의 launch receipt가 일치할 때만 정규화한다. Legacy는 Native 증거 부재로 추정하지 않는다.

Legacy receipt prototype은 별도 zgmini 후보 브랜치 codex/6876-legacy-core-invocation-receipt-20261212에 구현했다. 기존 Legacy fixed-entry 분기에서 동일 Node/local-cycle.mjs --publish 호출과 cwd/stdout/stderr/inherited environment를 유지하고, 실행 전후 Legacy HEAD 및 tracked worktree clean, 고정 Parent Node의 WMI executable/PID/creation/command identity, 자식의 spawn PID, 실제 local-cycle-last-run.json의 고유 fresh hash, same-cycle/status/source/Task Engine origin/producer hashes를 검사한다. 성공한 zero-exit 및 모든 증거 일치 시에만 local-core-release-last-run.json 안에 ZGMINI_LEGACY_CORE_INVOCATION_V1을 중첩해 기록한다. 실패·미확인 시 top-level child exit result는 변경하지 않고 nested receipt를 UNVERIFIED로 남긴다. 이 영수증은 Native provenance를 주장하지 않는다.

PC hybrid policy prototype은 fixed launch receipt의 nested legacyInvocation을 읽어 Core completion과 Parent/child PID·creation time, Cycle, source, completion file SHA, parent command digest 및 worktreeClean을 다시 결속한다. Legacy Archive는 독립 Legacy manifest/effect proof, config-source=HEAD, 승인 자손, clean tracked worktree 및 same-cycle Writer PUBLISH를 요구한다. Writer가 VERIFIED_WITH_GAPS여도 same-cycle PUBLISH가 확인되면 Legacy Archive 보존을 계속 허용한다. 이 prototype과 단위시험은 아직 실제 Windows에서 재검증하지 않았다. 더 중요한 점은 새 코드는 현재 설치된 stable entry에 아직 반영되지 않았다는 것이다. 운영 사용 전에는 Native immutable Entry manifest와 coreReleaseInstall에 정확한 delta를 별도 승인된 writer release/activation으로 설치하고, 복구·rollback 및 실제 Windows 실행 증거를 확인해야 한다. 그 설치 전 실제 현재 운영 Legacy 분기는 기존과 동일하게 Legacy receipt가 없으므로 hybrid adapter에서 UNKNOWN으로 차단되어야 한다.

## 3. 세 갈래 실행 상태 기계

### NATIVE_VERIFIED — 중복 Archive 종료

필요한 증거를 모두 같은 실행으로 결속한다.
1. Legacy checkout은 별도 Legacy 승인 기준의 자손이고 config.source와 HEAD가 일치하며 tracked worktree가 clean하다.
2. config.coreRelease의 source, requestId, manifestSha256, activationId를 읽는다. coreReleaseInstall은 설치 pointer일 뿐 실행 source로 간주하지 않는다.
3. local-core-completed-last-run은 허용된 완료 상태, publicationExit=0, coreCheckoutSourceSha를 가진다.
4. nested coreReleaseExecution의 source/request/manifest/activation, runId, PID, process creation identity와 nativeOriginVerified=true가 선택값과 일치한다.
5. coreResultLineage가 VERIFIED이고 Core Cycle ID가 완료 record 및 Writer Cycle과 일치한다.
6. Writer는 동일 source/Cycle의 VERIFIED + PUBLISH, Publication Ledger는 동일 source의 VERIFIED여야 한다.
7. 고정 launch receipt는 동일 source/runId의 CHILD_EXIT_OBSERVED, exitCode 0이어야 한다.
8. 실제 outer invocation과 producer/consumer process identity 및 시간 순서가 검증돼야 한다.
9. 해당 Native run에서 기존 Archive가 중복 실행되면 안 된다는 effect mapping이 명시적으로 승인돼야 한다.

통과 시:
- 별도 RETIRED_NATIVE_DUPLICATE receipt를 남긴다.
- LOCAL_STORED 또는 PUBLISHED로 기록하지 않는다.
- Native Core의 collection/publication 결과와 Task exit 의미를 혼동하지 않는다.
- 성공 여부/exit code는 실제 outer VBS 반환 계약에 대한 승인된 명세로 정의한다. 현재 exit code를 임의로 0으로 바꾸지 않는다.

### LEGACY_PRESERVE — 기존 Archive 동작 유지

Legacy 모드로 분류하려면 Native selector의 부재만으로 판정하지 않는다. 실제 Legacy Core completion, Legacy source/checkout, config source, Writer/Publication ownership을 확인한다.

Legacy Archive를 수행하려면 아래 둘 중 하나가 입증되어야 한다.
- 정확한 기존 Legacy restore preimage로 복원되고 기존 V3 pin-only contract를 그대로 충족한다.
- 별도 승인된 Legacy successor contract가 승인 기준 커밋에서 현재 Legacy checkout까지의 모든 manifest/overlay와 변경 경로를 검증하고, 기존 Archive의 필수 effect를 그대로 수행한다.

두 번째 경로는 현재 아직 입증되지 않았다. 31개 commit subject만으로 승인 manifest 검증을 대체하지 않는다.

Legacy 원본 Archive 기능을 유지한다는 것은 해당 Legacy 모드에서 필요한 CNN/composite/기타 Legacy-only operation 및 데이터 의미를 보존한다는 뜻이다. Native mode에서 중복 실행을 retire한다고 해서 Legacy mode의 원본 실행까지 비활성화하지 않는다.

### UNKNOWN_OR_FAILED — 성공으로 가장하지 않고 차단

다음 경우:
- core selector와 완료 record 충돌
- completion/Writer/Publication/Cycle/manifest 불일치
- 현재 outer invocation의 process identity 불명확
- active Core cycle 존재
- source lineage, Legacy manifest 또는 restore baseline 검증 실패
- 저장 공간/ACL/atomic operation 상태 불명
- 일부 필수 기능만 확인됨

결과는 기존 실패/UNKNOWN 경로로 전파한다. V3 preflight failure를 무시하지 않는다.

## 4. Handoff 수명주기: R19-C의 256-entry 포화 해소 후보

현재 R19-C의 append-only claim은 256-entry 제한 내에서 약 128 pair 후 용량을 소진할 수 있다. 자동 삭제는 기존 승인으로 허용되지 않았으므로 이 절은 연구 후보이며 설치 권한이 아니다.

검토할 대안:
- 고정 개수의 slot directory(최대 256 pair)를 mkdir의 원자적 생성으로 예약한다. 전역 lock/새 scheduler는 추가하지 않는다.
- 각 slot은 producer receipt, atomic consumer claim, terminal state를 포함한다. 파일명과 schema는 정해진 범위만 허용한다.
- 생성 전 기존 slot을 검사하되, consumed/abandoned state와 기록된 PID+process creation identity가 현재 프로세스 목록에 더 이상 존재하지 않을 때만 해당 임시 slot을 재사용 후보로 표시한다.
- PID 재사용은 PID 단독으로 판단하지 않고 process creation identity를 함께 비교한다.
- process enumeration은 complete=true와 VERIFIED를 반환해야 하며 관측 시각이 재사용 판정 시점보다 미래이거나 5초보다 오래되면 무효다. process enumeration 실패, 권한 부족, 시계 오류, reparse/hardlink/path mismatch, partial JSON, claim 상태 모호성은 slot을 유지하고 fail closed 한다.
- 동시 producer는 slot의 원자적 예약으로 충돌을 피한다. slot 수는 절대로 256을 초과하지 않는다.
- 이미 소비된 claim의 삭제/재사용은 명시된 보존기간, outer process 부재, claim fsync, receipt/claim state 확인, exact filename allowlist를 모두 만족해야 한다.
- 오래된/불명확한 기록을 일괄 삭제하지 않는다. 256개 모두 active/ambiguous이면 새로운 작업을 차단하고 증거를 보존한다.

필수 시험:
- 2개 이상의 동시 producer와 consumer
- producer/consumer 각각의 crash point
- PID 재사용 및 process creation mismatch
- consumer가 claim 작성 전/후 종료
- 256개 slot 최대치 및 257번째 거부
- empty/partial/oversized JSON, symlink/reparse/hardlink/path traversal
- ACL 변경, fsync 실패, 디스크 오류
- 이미 종료된 pair만 제한적으로 재사용 가능
- active/ambiguous pair 절대 정리하지 않음

이 정책은 R19-D의 기존 자동 evidence 삭제 금지를 대체하지 않는다. 실제 cleanup/reuse를 켜기 전 Owner 승인과 보존/복구 설계가 별도로 필요하다.

## 5. 효과/복구 범위

변경하지 않는 대상:
- 기존 V3 source bytes 및 approval history
- Task XML 및 기존 외부/내부 VBS bytes
- Core fixed entry 및 Native immutable release contents
- 기존 config, selected release, install pointer
- CNN/composite stored data, checked-history 자료, SQLite/D1 schema/data
- R38/R33/R31 및 별도 운영 이슈

향후 설치를 검토할 수 있는 최소 파일 목록과 각 file hash, role, before/after, install lock, backup path, atomic replacement, readback, rollback, restore order를 별도 delta manifest에 기록한다. Core immutable release 변경이 필요하다면 기존 A/B activation/restore contract를 통한 별도 release로만 수행하고, 현재 Native release 파일을 직접 덮어쓰지 않는다.

Legacy restore 계약은 원본 Archive 실행 파일 복원과 기존 승인/Task/VBS 복원 순서를 정확히 정의해야 한다. Native release를 rollback하기 전에 Archive와 Legacy 호환 상태를 복원하며, 각 단계의 readback이 실패하면 다음 단계를 진행하지 않는다.

## 6. 수용 기준

1. NATIVE_VERIFIED: 동일 실행의 Native completion, Writer, Publication, Cycle 및 launch receipt를 모두 증명한 경우만 retirement receipt 생성.
2. LEGACY_PRESERVE: 정확한 restore preimage 또는 승인 manifest 전체를 증명한 경우만 기존 Archive effect 실행.
3. UNKNOWN/FAILED: exit/result를 성공으로 바꾸지 않고 기존 실패 반환을 보존.
4. V3 원본·Task/VBS·역사자료·DB/D1 무변경.
5. bounded slot가 256을 초과하지 않고 active/ambiguous evidence를 삭제하지 않음.
6. clean/mismatch/stale/partial/failed/concurrent/crash/replay/restore/rollback/history-preservation 시험.
7. Owner가 별도 승인한 install delta 및 restore contract가 존재.
8. 설치 후 강제 실행 없이 자연 예약 실행으로 Native와 Legacy 양쪽 효과 및 기존 CNN/composite 저장/발행을 확인.

## 7. 단계 계획

- H1: 본 문서와 실제 V3/Legacy restore contract 정합성 검토.
- H2: 세 갈래 pure decision contract 및 테스트.
- H3: bounded slot lifecycle 독립 prototype 및 crash/concurrency 시험. Production directory와 분리.
- H4: Legacy manifest/overlay 전체 증명 및 기능 소유권 매트릭스.
- H5: install/restore/rollback delta 명세와 독립 코드 리뷰.
- H6: Owner effect approval 이후에만 별도 PR/install.
- H7: 자연 예약 실행, 데이터/API/화면, Legacy restore 복구 리허설. 종료 원장 및 모든 관련 PR/issue 정리.

현재 판정: 설계 개발과 실제 운영 효과 승인은 별개다. 이 브랜치의 변경은 문서/연구/test 범위만이며, 운영 설치·Task/VBS/config/V3/DB/D1 변경은 수행하지 않는다.
