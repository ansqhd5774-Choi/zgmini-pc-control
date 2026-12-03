import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {need,readAllPages,publicPcReportProjection} from './common.mjs';
import {renderBoundedReport,resolveUploadPolicy,hasVerifiedReportComment,confirmVerifiedReportComment,verifyReusedReportDelivery} from './report-upload-verified.mjs';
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
const {json,txt}=renderBoundedReport(repository.data.private?report:
 publicPcReportProjection(report),policy.maxReportBytes);
const allComments=()=>readAllPages(async page=>{const r=await api(`issues/${pointer.issueNumber}/comments?per_page=100&page=${page}`);need(r.status===200,'REPORT_COMMENTS_LOOKUP_FAILED');return r.data;});
const originalDelivered=await verifyReusedReportDelivery({api,repository:policy.controlRepository,
 issueNumber:pointer.issueNumber,report,maxReportBytes:policy.maxReportBytes,readComments:allComments,
 project:repository.data.private?r=>r:publicPcReportProjection});
if(originalDelivered){
 // Retain this duplicate's local pointer/workspace and the original ledger.
 // No new remote files/comment, no cleanup of the original, no worker replay.
 console.log(JSON.stringify({status:'REPORT_REUSED_VERIFIED_ORIGINAL',issueNumber:pointer.issueNumber}));
}else{
const published=await uploadVerifiedReportPairAtomic({api,repository:policy.controlRepository,runId,attempt,seat,json,txt});
const files=published.links;
const marker=`<!-- zgmini-pc-result:${runId}:${attempt}:${seat} -->`,runUrl=`https://github.com/${policy.controlRepository}/actions/runs/${runId}`;
const publishedReport=JSON.parse(json);
const transfer=publishedReport.reportTransfer;
const scopeNotice=transfer?.status==='SUMMARY_ONLY'?
 '\n\n**전송 범위: SUMMARY_ONLY — 파일별 목록은 PC 원장에만 보존. 이 댓글은 전체 inventory/해시의 원격 검증 증거가 아닙니다.**':'';
const body=`${marker}\n**${publishedReport.status} — ${publishedReport.code}**${scopeNotice}\n\n실행: ${runUrl}\n\n${files.map(x=>'- '+x).join('\n')}\n\nJSON 결과:\n\n\`\`\`json\n${json}\`\`\`\n\nTXT 결과:\n\n\`\`\`text\n${txt}\`\`\`\n`;
let comments=await allComments();
if(!hasVerifiedReportComment(comments,{marker,body})){try{const post=await api(`issues/${pointer.issueNumber}/comments`,'POST',{body});need(post.status===201,'REPORT_COMMENT_WRITE_FAILED');}catch(error){comments=await allComments();need(hasVerifiedReportComment(comments,{marker,body}),'REPORT_COMMENT_OUTCOME_UNKNOWN');}}
// A successful POST response is not enough: require exact remote bot receipt.
// Read-only bounded retries absorb GitHub indexing delay; never repeat POST.
await confirmVerifiedReportComment({readComments:allComments,marker,body});
console.log(JSON.stringify({status:'REPORT_UPLOADED',issueNumber:pointer.issueNumber,resultFiles:files.length,artifactBytes:0,atomicCommitSha:published.commitSha,atomicCommitCreated:published.atomicCommitCreated,runUrl}));
// Only after the durable JSON/TXT pair and matching comment are confirmed may
// optional local temporary cleanup begin; its failure remains non-fatal.
const cleanup=cleanupVerifiedJobTemps({root,runId,attempt,seat,issueNumber:pointer.issueNumber,
 report,remoteFilesVerified:files.length===2,commentVerified:true});
console.log(JSON.stringify({tempCleanup:cleanup.status,code:cleanup.code??null,removedFiles:cleanup.files??0}));
}
