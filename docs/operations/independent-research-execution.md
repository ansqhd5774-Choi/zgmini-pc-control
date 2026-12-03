# 독립 Controller 공통 연구 실행

새로운 저장자료 연구 함수를 추가할 때 Controller 작업명·함수별 어댑터·Workflow를 새로 설치하지 않는다. 기존 독립 Watchdog의 `pc-independent-research` 요청으로 불변 코드의 export를 실행한다. 기존 A/B/C 설치·게시·복구 경로는 변경하지 않는다.

## 일반챗 요청 방법

제어 저장소에 제목 `pc-independent-research`, 라벨 `pc-independent`를 가진 새 Issue를 생성한다. 본문은 아래 JSON이다. `sourceSha`는 실행할 코드의 정확한 40자리 커밋이며 연구 브랜치도 사용할 수 있다. 함수가 변경되면 새 SHA와 고유 requestId를 사용한다. 별도 Owner 재승인이나 작업별 Controller 등록은 필요하지 않다.

```json
{
  "schema": "ZGMINI_INDEPENDENT_RESEARCH_V1",
  "requestId": "pc-w06-r3-research-20261204-01",
  "sourceRepository": "ansqhd5774-Choi/zgmini",
  "sourceSha": "ea976ff401785aa0e9e98c5b0d5787fb54b058ee",
  "entry": "scripts/pc-writer/etf-market-fear-greed-r3-research.mjs",
  "exportName": "compareStoredEtfMarketCandidates",
  "args": [{"$dataPath": "pc-writer"}, {"throughDate": "2026-12-02"}],
  "readPaths": ["pc-writer/marketparquet-paid/etf_daily"],
  "packages": ["hyparquet"],
  "timeoutSeconds": 300,
  "checks": [
    {"id":"nasdaq-250-scores","pointer":"/reports/nasdaq/points","length":250,"finiteFields":["A","B","C","D","E"]},
    {"id":"dow-250-scores","pointer":"/reports/dow/points","length":250,"finiteFields":["A","B","C","D","E"]},
    {"id":"russell-250-scores","pointer":"/reports/russell/points","length":250,"finiteFields":["A","B","C","D","E"]}
  ]
}
```

공개 Issue와 `args`에 인증정보·원자료·비공개 점수를 넣지 않는다. 저장자료는 `readPaths`로 지정하고 일반 실행 인자만 전달한다.

`args`는 JSON 인자 배열이다. 단일 키 `$dataPath` 객체는 운영 data root 아래의 상대 경로로 치환된다. 이것은 읽기 권한을 부여하지 않으며 실제 읽기 권한은 `readPaths`에 한정된다. `packages`는 현재 운영 연구 환경에 설치된 패키지를 재사용하며 npm 설치나 의존성 업데이트를 수행하지 않는다. 기본 ESM 상대 import는 불변 Git Tree/Blob에서 자동 확보하고 Blob SHA를 확인한다. 패키지 파일은 기존 설치본에서 실행 임시 공간으로 복사한다. 보호 데이터·설정·인증은 코드 checkout에 복사하지 않는다.

## 실행과 결과

- Owner·대상 저장소 인증 및 설치 번들 검증 이후에만 요청을 처리한다.
- 연구는 별도 제한된 Node 프로세스로 실행한다. 운영 파일 쓰기, 자식 프로세스, 기본 네트워크 진입점은 허용하지 않는다. source와 명시된 저장자료만 읽고 결과 파일만 작성한다. 기존 인증 환경변수를 자식에 전달하지 않는다.
- 신뢰하는 사용자 저장소 코드를 위한 연구 경로다. 임의 외부의 적대적 코드를 실행하기 위한 보안 격리 서비스로 취급하지 않는다. 모든 권한의 운영 작업을 읽기 전용으로 위장하는 경로도 아니다.
- 함수·서명·연구 코드 변경은 새 요청의 데이터이며 새로운 Controller operation 또는 설치 조건이 아니다. 네이티브 애드온·외부 서비스·운영 쓰기가 필요한 작업은 기존 효과별 경로를 사용한다.
- 계산은 비동기로 진행한다. 실제 연구 자원의 메모리·동시 실행 수만 제한하며, 대기 연구가 다른 A/B/C 요청의 접수를 차단하지 않는다.
- `QUEUED / RESEARCH_RUNNING`은 실행 중이다. 조회 시간 종료를 계산 실패로 판정하지 않는다. 원래 요청을 관찰하며 같은 계산을 재제출하지 않는다.
- 완료 결과 전체는 기존 보호 영수증 디렉터리의 `research-result-<원본이슈번호>.json`에 보존한다. 공개 댓글에는 실행 소스, 완료 상태, 체크별 건수·유한값 개수·통과 여부와 결과 해시만 반환한다. 원자료·점수 배열·자유 텍스트는 공개하지 않는다.
- `PASS`는 함수 실행과 지정한 결과 체크 통과다. 산식 선택·설치·게시·서비스 반영 완료를 뜻하지 않는다.
- 전달 오류는 저장 영수증으로 회수한다. 같은 requestId·같은 본문은 기존 결과를 재사용하고, 본문 변경이나 실행 불명은 재실행하지 않는다. `UNKNOWN`은 실제 실패와 구분한다.

## 재발 방지 검증

새 함수·다른 인자에 대한 같은 실행기 재사용, 소스 변조·잘린 Tree 거부, 비공개 결과 보존, 운영 파일 쓰기·통신·자식 실행 차단, 결과 재사용과 전송 재개, 실행 불명 무재실행, 연구 중 다른 요청 진행을 기존 독립 CAS 회귀검사에 포함한다. 소스/fixture 검증과 운영 갱신·실자료 실행·자동 회수 증거는 별도로 기록한다.
