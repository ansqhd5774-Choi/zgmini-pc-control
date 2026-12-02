# GitHub 기능별 실행 경로와 도구 부재 판정

## 원인과 적용 원칙

2026-12-03 확인: GitHub 연결 도구와 GitHub CLI의 Owner 인증은 정상이었으나,
연결 도구에는 신규 workflow_dispatch 기능이 없었다. 특정 기능 부재를 연결
전체 부재로 확대하고 대체 실행 경로를 선택하지 않아 작업이 멈춘 것이 문제다.
워크스페이스 origin이 GitHub가 아닌 경우도 있으므로 현재 cwd를 대상 저장소로
추정하지 않는다. 다른 작업의 미커밋 파일을 보존하고 실제 저장소 소스를 확보한다.

1. 필요한 기능을 먼저 정한다: 파일 읽기, Issue 작성, 신규 Workflow 실행, 결과 조회는 별개다.
2. 현재 도구 목록에서 해당 기능을 확인한다. 연결 도구가 지원하면 그 도구를 우선한다.
3. 기능이 없으면 기존 인증된 gh CLI의 동일 기능을 사용한다. 연결 도구 부재만으로 중단하지 않는다.
4. CLI가 없으면 아래 고정 Issue 경로의 실제 운영 검증 상태를 확인한다. 요청 저장만으로 실행 가능하다고 보고하지 않는다. W06 고정 Issue 경로는 아래 실제 실행 증거로 검증됐다.
5. 전송 성공과 실행 성공을 구분하고 원본 Issue의 Run 링크·최종 결과·artifact를 회수한다.
6. 전송 timeout/결과 불명에는 원본 요청과 Run을 먼저 조회한다. 다른 경로로 같은 효과를 중복 제출하지 않는다.

인증 실패·403 등 실제 권한 거부를 기능 미지원으로 간주하거나 다른 경로로 우회하지 않는다.
모든 인증된 실행 경로가 실제로 없는 환경만 해당 작업의 AUTOMATION_BLOCKED로 보고한다.
도구가 노출되지 않은 이유를 저장소 코드에서 확정하거나 OpenAI 연결 도구의 기능을
수정했다고 주장하지 않는다. 외부 도구 제공 자체의 영구 가용성은 보장할 수 없다.

## 실제 검증 상태 — 2026-12-03

- 연결 도구 Owner 조회, Issue 생성 및 기존 gh CLI 인증 확인.
- 정확 source 4a95a5bef0c73b8fc9b5ce6babd6e7d2c922b974의 CLI Workflow 실행 Run
  [46935286721](https://github.com/ansqhd5774-Choi/zgmini/actions/runs/46935286721) SUCCESS.
  Hosted 계약 검사·browser tools 검사·실제 390/1440 화면 검사와 artifact 업로드 성공.
- 본체 [PR #1811](https://github.com/ansqhd5774-Choi/zgmini/pull/1811) Main 711a66f6536aa08e544212d0c7d67454bacff174 반영.
- Issue 자동 실행 [#1813](https://github.com/ansqhd5774-Choi/zgmini/issues/1813) → [Run 46938073095](https://github.com/ansqhd5774-Choi/zgmini/actions/runs/46938073095) SUCCESS (source 221156954363d834f91d80ec4652ccbdc1c08e7e). 2026-12-03 03:02:55 KST 접수, 03:17:39 Run 생성, 03:19:27 완료. admit-issue/cnn-live-ui/report-issue 3/3 SUCCESS, 동일 requestId claim 및 최종 댓글, artifact 15637209989. PC1440/모바일390 1D/1W 4/4 MATCHED. 초기 미관측은 이벤트 지연이었으며 자동 실행은 실제 성공했다. #1813 종료, 재실행 금지.
  원본 #1812는 미실행 상태에서 취소했으며 지연 이벤트도 closed 상태 검사로 거부된다.
- 초기 PR 이벤트 미관측 이후 #1810 Run 46936153846, #1811 Run 46936200951의 생성 확인. 이 관측만으로 PR CI PASS를 주장하지 않는다.
- 지연의 GitHub 내부 원인은 확정되지 않았다. 연결 도구 부재나 Controller 고장으로 확대하지 않는다.

CLI가 있는 Codex는 기존 인증 CLI를 사용하고, CLI가 없는 일반 ChatGPT는 등록된 W06 고정 Issue 경로를 사용할 수 있다. #1813 성공 범위를 다른 Workflow 또는 영구 가용성으로 확대하지 않는다. 같은 효과의 중복 제출 금지, 새 필수 절차 없음.

## W06 고정 Workflow Issue 계약 (실제 #1813 성공)

저장소: `ansqhd5774-Choi/zgmini`
제목: `fixed-workflow-run`
라벨: 필요 없음. 생성 이벤트에 필요한 내용이 모두 포함되어 라벨 시점 경합이 없다.
본문은 설명 없이 다음 JSON만 사용한다. requestId는 새 UUID v4를 사용한다.

```json
{
  "schema": "ZGMINI_FIXED_WORKFLOW_REQUEST_V1",
  "workflow": "w06-cnn-production-viewport-readonly",
  "requestId": "새 UUID v4",
  "inputs": { "mode": "current-point" }
}
```

`mode`는 `current-point` 또는 `full`만 허용한다. 임의 workflow/ref/명령은 받지 않는다.
발행자·저장소를 인증하고 기존 Workflow가 직접 처리한다. 추가 Runner, PC 설치,
별도 토큰, cron, Owner 승인 절차가 필요 없다. 이 등록을 다른 운영 쓰기 작업으로 확대하지 않는다.

RUNNING 댓글은 접수/claim이며 PASS가 아니다. 같은 Issue를 재실행하거나 결과 불명에
새 Issue를 만들지 않는다. 최종 댓글의 Run 링크와 `w06-cnn-production-1d-readonly`
artifact를 확인한다. 실행 실패도 같은 Issue에 반환한다. 완료된 요청의 결과를 재사용한다.

CLI가 있는 경우에는 기존 `gh workflow run w06-cnn-production-viewport-readonly.yml
--repo ansqhd5774-Choi/zgmini --ref main -f mode=current-point`도 사용할 수 있다.
한 요청에 CLI와 Issue를 동시에 실행하지 않는다. CLI의 HTTP 204만으로 완료 처리하지 않는다.
