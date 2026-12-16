# 조합 실행 R1 — #6869

`recipe-execution-r1.mjs`는 기존 승인된 호출자가 제공한 읽기 전용 adapter만 조합하는 라이브러리다. 현재 Controller/Runner 설정, pc-job intake, 자동 실행 정책을 변경하지 않는다.

- 실행 입력: 명시적 `ZGMINI_SHARED_SKILL_EXECUTION_R1` 계획, 등록 색인, 입력 JSON, 기존 승인 adapter, 선택 체크포인트 및 저장 callback.
- 기존 DESIGN_ONLY 레시피는 자동 실행되지 않는다. 입력 binding과 adapter 검증이 된 실제 업무 계획부터 연결한다.
- 등록된 PROD_VERIFIED READ_ONLY만 실행한다. 병렬은 멱등 스킬과 adapter의 독립성 확인 범위에서 최대 4개. 운영 쓰기와 Cline 격리 적용은 이 초기 구현에 포함하지 않는다. 기존 정규 경로로 별도 실행할 수 있다.
- 체크포인트는 계획·색인·입력 해시와 단계별 입력 해시를 결속하고 caller의 reuse callback으로 유효성을 다시 판정한다. 저장은 기존 원장/파일 어댑터를 caller가 제공한다. 기본 callback은 영구 저장을 하지 않는다.
- 성공 단계 재사용, 의존 실패 차단, 무관한 독립 읽기 계속, 멱등 transport 최대 1회 재시도. 비정상 반환은 실패. 비밀 원자료를 keyOutput에 넣지 않는다.
- 검증: `node --test tests/shared-skill-recipe-execution-r1.test.mjs`. 테스트는 실제 JS 실행의 회귀시험이며 운영 업무 성공 실증은 별도다.

다음 연결: 기존 GitHub 조회 adapter를 실제 업무 계획으로 적용하고, 원장 저장·재개 후 측정한다. 기존 운영 승인이나 별도 설치를 요구하지 않는다.

## GitHub 실제 연결 (R1)
`auditMergedPr` in `recipe-github-r1.mjs` uses existing authenticated `gh api` GET; exact merged SHA, authorized repositories, one page added/modified only. Caller provides a private existing single-writer checkpoint directory. No untrusted/shared checkpoints; resume rechecks live PR binding and file list, reuses prior commit-pinned blob evidence only from trusted local receipts. API counts include revalidation. No token export, PC dispatch or operating writes. This first adapter is one registered skill, not proof of multi-skill operational composition. Tests use injected fixture GET; real authenticated run is separate.

## Writer 소스 증거 조합
`auditWriterSource` connects GH-PR-FILES-SHA-R1 then GH-WRITER-SOURCE-TEST-R1 via the coordinator. Exact same-repository PR head and CI run/job/check identities must match; merge SHA is separate. Reuse only validated PR checkpoint, re-read CI evidence; no workflow dispatch or Writer installation. This verifies existing source evidence, not runtime deployment or general Writer tests. Fixture tests are not real operational execution.

## Cline A급 연계
`advanceClineVerification` is an explicit serial bridge, outside the read-only coordinator. It reuses canonical request validation and existing `submitPcJob`, binds source-audit evidence, persists submission intent before POST and never auto-replays. The caller supplies an authenticated exact receipt recovery adapter and private single-writer store. Existing manual/direct development remains available; this is not a gate. Fixture tests do not establish real PC execution. Exact recovery adapter integration is still required for unattended composition.
