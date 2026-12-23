import {APPROVAL_ROUTES,inspectSharedIssueAdmission} from './issue-admission.mjs';
export const MARKER='<!-- zgmini-issue-label-title-mismatch -->';
export const MAINTENANCE_TITLES=Object.freeze([
 'pc-controller-update','pc-independent-cas-refresh-preimage','pc-independent-cas-readonly',
 'pc-independent-cas-approval-candidate','pc-watchdog-b-upgrade','pc-watchdog-protected-drift-readonly',
 'pc-watchdog-activation-first-fail-readonly','pc-watchdog-handoff-status-readonly','pc-watchdog-guardian-activate',
 'pc-r6-host-register','pc-watchdog-current-refresh','pc-independent-controller-recovery',
 'pc-controller-installed-recovery','pc-controller-recovery-inspect','pc-maintenance-handoff',
 'pc-independent-installed-recovery','pc-controller-s6-once','pc-theme-nine-r54-sixfile-install',
 'pc-source-bundle-register','pc-writer-source-install']);
export const EXTRA_WRITER_TITLES=Object.freeze([
 'pc-writer-provider-flags-once','pc-approved-runtime-b','qfr-r2-public-sqlite-append-once',
 'qfr-r4-public-d1-preflight-once','pc-writer-task-create-once','pc-writer-task-recover-once',
 'pc-writer-task-finalize-once','r47-existing-task-run-once','marketparquet-exact-task-retire-once']);
const routes=Object.values(APPROVAL_ROUTES);
const writerTitles=[...routes.map(r=>r.title),...EXTRA_WRITER_TITLES];
const delegated=title=>inspectSharedIssueAdmission({title,labels:['pc-writer-b-install'],body:''}).code==='DEDICATED_EXACT_WORKFLOW_ROUTE';
const postcheck=/^PC Update pc-[a-z0-9][a-z0-9-]{7,75} postcheck$/;
const safeTitle=t=>['pc-maintenance','pc-job','pc-writer-b-install',...MAINTENANCE_TITLES,...writerTitles].includes(t)?t:'[redacted unrecognized title]';
export function evaluateIssueLabelTitle(issue={}){
 const labels=Array.isArray(issue.labels)?issue.labels.map(l=>typeof l==='string'?l:l?.name):[];
 const actualLabels=['pc-maintenance','pc-job','pc-writer-b-install'].filter(l=>labels.includes(l));
 if(issue.pull_request||!actualLabels.length)return {status:'SKIPPED'};
 const title=issue.title;
 let q;try{q=JSON.parse(issue.body);}catch{}
 const expectedTitles=[...new Set(actualLabels.flatMap(l=>l==='pc-maintenance'?MAINTENANCE_TITLES:l==='pc-job'?['pc-job']:writerTitles))].sort();
 // This is title classification only, never execution authorization.
 const match=actualLabels.some(l=>l==='pc-maintenance'?MAINTENANCE_TITLES.includes(title):
 l==='pc-job'?title==='pc-job'||postcheck.test(title):
 writerTitles.includes(title)||delegated(title));
 if(match)return {status:'MATCH'};
 let recommendedTitle=null;
 if(actualLabels.includes('pc-maintenance')&&q?.schema==='ZGMINI_PC_MAINTENANCE_REQUEST_V1'&&q.operation==='controller-update')recommendedTitle='pc-controller-update';
 if(actualLabels.includes('pc-job')&&q?.schema==='ZGMINI_PC_JOB_V1')recommendedTitle='pc-job';
 if(actualLabels.includes('pc-writer-b-install')){
 const hints=routes.filter(r=>q?.schema===r.schema&&q?.operation===r.operation);
 if(hints.length===1)recommendedTitle=hints[0].title;
 }
 return {status:'MISMATCH',code:'ISSUE_LABEL_TITLE_MISMATCH',actualLabels,actualTitle:safeTitle(title),expectedTitles,recommendedTitle};
}
export function formatMismatch(result){
 if(result.status!=='MISMATCH')throw Error('NOT_MISMATCH');
 return [MARKER,'## 요청 라벨·제목 불일치','code='+result.code,
 'actualLabels: '+result.actualLabels.join(', '),'actualTitle: '+result.actualTitle,
 'expectedTitles: '+result.expectedTitles.join(', '),
 'Writer B 위임 제목은 기존 issue-admission 계약도 참조하십시오.',
 'recommendedTitle: '+(result.recommendedTitle??'null'),
 '중복 이슈를 생성하지 말고 기존 이슈 제목을 수정하십시오.'].join('\n');
}
