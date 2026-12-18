import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {need,readAllPages,publicPcReportProjection} from './common.mjs';
import {renderCompleteReport,resolveUploadPolicy,hasVerifiedReportComment,confirmPostedReportComment} from './report-upload-verified.mjs';
import {uploadVerifiedReportPairAtomic} from './report-upload-atomic.mjs';
import {cleanupVerifiedJobTemps} from './report-temp-retention.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const token=process.env.GITHUB_TOKEN;need(token,'REPORT_AUTH_MISSING');
const seat=process.env.RUNNER_NAME?.match(/^zgmini-pc-0([1-6])$/)?.[1],runId=process.env.GITHUB_RUN_ID,attempt=process.env.GITHUB_RUN_ATTEMPT||'1';
need(/^\d{1,20}$/.test(runId??'')&&/^[1-6]$/.test(seat??'')&&/^\d{1,3}$/.test(attempt),'REPORT_ID');
const pointer=JSON.parse(fs.readFileSync(path.join(root,'reports',`${runId}-${attempt}-${seat}.json`)));
let policyBytes=null;try{policyBytes=fs.readFileSync(path.join(root,'config/operations.json'));}catch{}
const policy=resolveUploadPolicy(policyBytes,{pointer,runId,attempt,seat});
need(process.env.GITHUB_REPOSITORY===policy.controlRepository,'REPORT_REPOSITORY');
const report=pointer.report;
need(Number.isSafeInteger(pointer.issueNumber),'REPORT_ISSUE');
const api=async(route,method='GET',body)=>{const response=await fetch('https://api.github.com/repos/'+policy.controlRepository+(route?'/'+route:''),{method,headers:{accept:'application/vnd.github+json',authorization:'Bearer '+token,'x-github-api-version':'2022-11-28','content-type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});let data;try{data=await response.json();}catch{data={};}return {status:response.status,data};};
// Do not trust an Issue payload (or environment variable) to declare this
// repository private. Confirm actual GitHub repository identity/visibility with
// the same trusted credential used for the fixed report transport. If the
// lookup fails, refuse to publish any possibly sensitive local Worker result.
const repository=await api('');
need(repository.status===200&&repository.data?.id===1442936296&&
 repository.data.full_name===policy.controlRepository&&
 repository.data.owner?.id===327938088&&
 typeof repository.data.private==='boolean','REPORT_REPOSITORY_UNVERIFIED');
const {json,txt,parts}=renderCompleteReport(repository.data.private?report:
 publicPcReportProjection(report),policy.maxReportBytes);
const allComments=()=>readAllPages(async page=>{const r=await api(`issues/${pointer.issueNumber}/comments?per_page=100&page=${page}`);need(r.status===200,'REPORT_COMMENTS_LOOKUP_FAILED');return r.data;});
// Every admitted run needs its own verified result pair and receipt.
// Engine ledger reuse prevents repeated effects; never suppress run evidence.
const published=await uploadVerifiedReportPairAtomic({api,repository:policy.controlRepository,runId,attempt,seat,json,txt,parts});
const files=published.links;
const marker=`<!-- zgmini-pc-result:${runId}:${attempt}:${seat} -->`,runUrl=`https://github.com/${policy.controlRepository}/actions/runs/${runId}`;
const publishedReport=JSON.parse(json);
const transfer=publishedReport.reportTransfer;
const scopeNotice=transfer?.status==='SUMMARY_ONLY'?
 '\n\n**전송 범위: SUMMARY_ONLY — 파일별 목록은 PC 원장에만 보존. 이 댓글은 전체 inventory/해시의 원격 검증 증거가 아닙니다.**':'';
const partNotice=parts.length?'\n분할 결과 '+parts.length+'개를 모두 원격 검증했습니다. JSON의 reportTransfer 경로와 해시로 전체를 조립합니다.':'';
const body=`${marker}\n**${publishedReport.status} — ${publishedReport.code}**${scopeNotice}${partNotice}\n\n실행: ${runUrl}\n\n${files.slice(0,20).map(x=>'- '+x).join('\n')}\n\nJSON 결과:\n\n\`\`\`json\n${json}\`\`\`\n\nTXT 결과:\n\n\`\`\`text\n${txt}\`\`\`\n`;
let commentId=null;
let comments=await allComments();
if(!hasVerifiedReportComment(comments,{marker,body})){try{const post=await api(`issues/${pointer.issueNumber}/comments`,'POST',{body});need(post.status===201,'REPORT_COMMENT_WRITE_FAILED');commentId=post.data?.id;}catch(error){comments=await allComments();need(hasVerifiedReportComment(comments,{marker,body}),'REPORT_COMMENT_OUTCOME_UNKNOWN');}}
// A successful POST response is not enough: require exact remote bot receipt.
// Read-only bounded retries absorb GitHub indexing delay; never repeat POST.
await confirmPostedReportComment({readComment:id=>api(`issues/comments/${id}`),readComments:allComments,commentId,issueUrl:`https://api.github.com/repos/${policy.controlRepository}/issues/${pointer.issueNumber}`,marker,body});
console.log(JSON.stringify({status:transfer?.status==='SUMMARY_ONLY'||transfer?.status==='INCOMPLETE'?'REPORT_SUMMARY_UPLOADED':'REPORT_UPLOADED',
 executionStatus:publishedReport.status,evidenceDelivery:transfer?.status??'FULL',returnContract:publishedReport.returnContract??null,
 partCount:parts.length,issueNumber:pointer.issueNumber,resultFiles:files.length,artifactBytes:0,atomicCommitSha:published.commitSha,atomicCommitCreated:published.atomicCommitCreated,runUrl}));
// Development proposals use the existing local private transport.
// Execution and delivery outcomes remain independent.
let developmentDelivery=null;
if(report.operation==='cline-development-proposal'&&report.status==='PASS'){
 try{
  const {recoverInstalledDevelopmentDelivery}=await import('./cline-development-delivery-recovery.mjs');
  const {execFileSync}=await import('node:child_process');
  const localEnv={...process.env};
  for(const key of Object.keys(localEnv)){
   if(['GH_TOKEN','GITHUB_TOKEN','GH_ENTERPRISE_TOKEN','GITHUB_ENTERPRISE_TOKEN'].includes(key.toUpperCase()))
    delete localEnv[key];
  }
  developmentDelivery=await recoverInstalledDevelopmentDelivery({
   root,
   requestId:report.requestId,
   run:(bin,args,options)=>execFileSync(bin,args,{...options,env:localEnv})
  });
 }catch{
  developmentDelivery={status:'PENDING',code:'DEV_PRIVATE_DELIVERY_PENDING'};
 }
 console.log(JSON.stringify({
  developmentDelivery:developmentDelivery.status,
  code:developmentDelivery.code,
  requestId:report.requestId,
  ...(developmentDelivery.status==='DELIVERED'?{
   sha256:developmentDelivery.sha256,
   bytes:developmentDelivery.bytes,
   receiptPersisted:developmentDelivery.receiptPersisted===true,
   ...(developmentDelivery.receiptPersisted!==true?{
    receiptCode:'DEV_DELIVERY_RECEIPT_PENDING'
   }:{})
  }:{})
 }));
}
// Only after the durable JSON/TXT pair and matching comment are confirmed may
// optional local temporary cleanup begin; its failure remains non-fatal.
const cleanup=cleanupVerifiedJobTemps({root,runId,attempt,seat,issueNumber:pointer.issueNumber,
 report,remoteFilesVerified:files.length===2+parts.length,commentVerified:true,
 developmentDelivery});
console.log(JSON.stringify({tempCleanup:cleanup.status,code:cleanup.code??null,removedFiles:cleanup.files??0}));
