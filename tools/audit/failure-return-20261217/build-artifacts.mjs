import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const cache=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217'),repo=path.resolve(import.meta.dirname,'../../..');
const out=path.join(repo,'results/failure-return-audit-20261217');fs.mkdirSync(out,{recursive:true});
const read=f=>JSON.parse(fs.readFileSync(path.join(cache,f)));
const repos=['zgmini-pc-control','zgmini'];
const runs=repos.flatMap(r=>read(r+'-runs.json')),prior=read('prior-attempts.json');
const issues=repos.flatMap(r=>read(r+'-issues.json')),comments=repos.flatMap(r=>read(r+'-comments.json'));
const logs=fs.readFileSync(path.join(cache,'run-log-audit.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const receipts=read('stored-results.json'),probe=read('diagnostic-probe.json');
// Recover technical request IDs from immutable local page caches, never publish bodies.
for(const repoName of repos){for(let page=1;page<1000;page++){
 const endpoint=`repos/ansqhd5774-Choi/${repoName}/issues?state=all&sort=created&direction=asc&per_page=100&page=${page}`;
 const file=path.join(cache,createHash('sha256').update(endpoint).digest('hex')+'.json');
 if(!fs.existsSync(file))break;const rows=JSON.parse(fs.readFileSync(file));
 for(const i of rows){let b;try{b=JSON.parse(i.body);}catch{continue;}
  if(typeof b?.requestId==='string'&&/^(?:pc-[a-z0-9-]{5,76}|[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/.test(b.requestId)){
   const row=issues.find(x=>x.repo===repoName&&x.number===i.number);if(row)row.requestId=b.requestId;
  }}if(rows.length<100)break;
}}
// Preserve previously observed failed attempts even if later API state changed/deleted.
const key=r=>r.repo+':'+r.id+':'+r.attempt;
const indexed=new Set([...runs,...prior].map(key)),needed=new Map(logs.filter(r=>!indexed.has(key(r))).map(r=>[key(r),r]));
const historical=new Map();
for(const name of fs.readdirSync(cache).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
 if(historical.size===needed.size)break;
 const doc=JSON.parse(fs.readFileSync(path.join(cache,name)));if(!doc?.workflow_runs)continue;
 for(const r of doc.workflow_runs){const repoName=r.repository?.name,k=repoName+':'+r.id+':'+r.run_attempt;
  if(needed.has(k)&&r.conclusion===needed.get(k).conclusion&&!historical.has(k))historical.set(k,{repo:repoName,id:r.id,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion,sha:r.head_sha,createdAt:r.created_at,updatedAt:r.updated_at,event:r.event,path:r.path,url:r.html_url,observedEarlier:true});
 }}
const unmatchedEarlier=needed.size-historical.size;
for(const [k,r] of needed)if(!historical.has(k))historical.set(k,{repo:r.repo,id:r.id,attempt:r.attempt,status:'completed',conclusion:r.conclusion,sha:null,createdAt:null,updatedAt:null,event:null,path:null,url:`https://github.com/ansqhd5774-Choi/${r.repo}/actions/runs/${r.id}`,observedEarlier:true,metadataUnavailable:true});
const allRuns=[...runs,...prior,...historical.values()];
const counts=(xs,key)=>{const o={};for(const x of xs){const k=key(x);o[k]=(o[k]??0)+1;}return o;};
const canonical=new Map();
for(const r of allRuns.filter(r=>['failure','cancelled','timed_out','startup_failure','action_required','stale'].includes(r.conclusion))){
 const key=r.repo+':run:'+r.id+':'+r.attempt;const log=logs.find(l=>l.repo===r.repo&&l.id===r.id&&l.attempt===r.attempt);
 canonical.set(key,{caseId:key,kind:'ACTION_TERMINAL',repo:r.repo,runId:r.id,attempt:r.attempt,conclusion:r.conclusion,executionSha:r.sha,at:r.createdAt,workflow:r.path,evidenceUrl:r.url,
  logStatus:log?.status??'NOT_RETRIEVED',codes:log?.codes??[],errorClasses:log?.errorClasses??[],unresolvedSymbols:log?.unresolvedSymbols??[],
  observedEarlier:r.observedEarlier===true,lastPass:null,firstFail:null,stageEvidenceStatus:'NOT_SEMANTICALLY_EXTRACTED_FROM_ACTION_LOG',diagnosticCompleteness:'UNVERIFIED',resultDelivery:'UNVERIFIED',receiptFiles:[],rootCauseStatus:log?.codes?.length?'CODE_OBSERVED_ROOT_CAUSE_NOT_AUTOMATICALLY_PROVEN':'UNVERIFIED',operationalWrites:'UNVERIFIED'});
}
for(const r of receipts.rows){
 const linked=r.issueNumber??issues.find(i=>i.repo==='zgmini-pc-control'&&r.requestIdHash&&i.requestIdHash===r.requestIdHash)?.number;
 const key=r.runId?'zgmini-pc-control:run:'+r.runId+':'+r.attempt:linked?'zgmini-pc-control:issue:'+linked:r.requestIdHash?'zgmini-pc-control:request:'+r.requestIdHash:'zgmini-pc-control:receipt:'+r.file;
 const retainedStages={lastPass:r.evidence.find(e=>e.lastPass)?.lastPass??null,firstFail:r.evidence.find(e=>e.firstFail)?.firstFail??null};
 if(canonical.has(key)){const c=canonical.get(key);c.receiptFiles.push(r.file);for(const [k,v] of Object.entries(retainedStages))if(v)c[k]=v;c.resultDelivery=r.txtPair?'RETAINED_JSON_AND_TXT_PRESENT':'RETAINED_JSON_PRESENT';if(r.evidence.some(e=>e.diagnosticComplete===false))c.diagnosticCompleteness='INCOMPLETE';continue;}
 canonical.set(key,{caseId:key,kind:'STRUCTURED_RECEIPT_CANDIDATE',repo:'zgmini-pc-control',runId:r.runId,attempt:r.attempt,issue:linked??null,...retainedStages,resultDelivery:r.txtPair?'RETAINED_JSON_AND_TXT_PRESENT':'RETAINED_JSON_PRESENT',diagnosticCompleteness:r.evidence.some(e=>e.diagnosticComplete===false)?'INCOMPLETE':'UNVERIFIED',receiptFiles:[r.file],rootCauseStatus:'UNVERIFIED',note:'Nested UNKNOWN/INCOMPLETE can be non-blocking; not an automatic operating failure'});
}
const failedResearch=comments.filter(c=>c.research&&c.research.completed===false&&c.research.failureCode);
for(const c of failedResearch){const key=c.repo+':issue:'+c.issue;
 const existing=canonical.get(key);if(existing){existing.evidenceUrls??=[];existing.evidenceUrls.push(c.url);continue;}
 canonical.set(key,{caseId:key,kind:'RESEARCH_TERMINAL',repo:c.repo,issue:c.issue,sourceSha:c.research.sourceSha,code:c.research.failureCode,diagnosticCode:c.research.diagnosticCode,checks:c.research.checks,
  evidenceUrls:[c.url],at:c.at,rootCauseStatus:c.research.diagnosticCode?'ERROR_CLASS_ONLY':'ORIGINAL_CAUSE_MISSING',operationalWrites:'UNVERIFIED'});
}
const candidates=comments.filter(c=>c.failureMention||c.returnIncomplete||c.research?.failureCode);
function jsonl(name,rows){fs.writeFileSync(path.join(out,name),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');}
function gz(name,rows){fs.writeFileSync(path.join(out,name),gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));}
jsonl('cases.jsonl',[...canonical.values()]);jsonl('comment-evidence.jsonl',candidates);jsonl('stored-receipts.jsonl',receipts.rows);jsonl('run-log-audit.jsonl',logs);
gz('run-inventory.jsonl.gz',allRuns);gz('issue-pr-inventory.jsonl.gz',issues);
fs.writeFileSync(path.join(out,'diagnostic-probe.json'),JSON.stringify(probe,null,2)+'\n');
if(fs.existsSync(path.join(cache,'latest-source-cross-check.json')))
 fs.copyFileSync(path.join(cache,'latest-source-cross-check.json'),path.join(out,'latest-source-cross-check.json'));
const scope={schema:'ZGMINI_FAILURE_RETURN_AUDIT_V1',cutoff:read('cutoff.json').cutoff,sourceCommit:'e6ab8b104ac5402f0f2e9a3298f448475eafcee5',
 completedAt:new Date().toISOString(),cutoffMeaning:'created_at upper bound; observed outcomes are not an atomic historical snapshot',
 actionScope:{selectedConclusions:['failure','cancelled','timed_out','startup_failure','action_required','stale'],successAndNeutralMetadata:'ENUMERATED_FOR_PRIOR_ATTEMPT_DISCOVERY',skippedEnumeration:'NOT_CLASSIFIED_AS_FAILURE_NOT_ENUMERATED',initialAllOutcomesPass:'PARTIAL_SUPERSEDED_BY_STATUS_FILTERED_DATE_PARTITIONED_CENSUS'},
 repositories:repos.map(repo=>({repo,issues:issues.filter(i=>i.repo===repo&&!i.pr).length,prs:issues.filter(i=>i.repo===repo&&i.pr).length,comments:comments.filter(c=>c.repo===repo).length,runs:runs.filter(r=>r.repo===repo).length,runConclusions:counts(runs.filter(r=>r.repo===repo),r=>r.conclusion??r.status)})),
 priorAttempts:prior.length,priorAttemptUnavailable:prior.filter(r=>r.status==='ATTEMPT_UNAVAILABLE').length,
 earlierObservedAttempts:historical.size,unmatchedEarlierLogRecords:unmatchedEarlier,
 logs:{targeted:logs.length,statuses:counts(logs,r=>r.status)},
 storedResults:{files:receipts.files,json:receipts.jsonCount,parseFailures:receipts.invalid.length,candidateFiles:receipts.rows.length},
 research:{summaryComments:comments.filter(c=>c.research).length,failedSummaryComments:failedResearch.length,failedIssues:new Set(failedResearch.map(c=>c.repo+':'+c.issue)).size,nullDiagnosticFailureIssues:[...new Set(failedResearch.filter(c=>c.research.diagnosticCode===null).map(c=>c.issue))]},
 canonicalCases:canonical.size,caseKinds:counts([...canonical.values()],r=>r.kind),commentCandidateRecords:candidates.length,
 paginationReconciliation:read('reconciliation.json'),
 limitations:['API snapshot is non-atomic; created_at upper bound excludes newer records but not later edits or state updates','Cancelled/skipped outcomes and nested UNKNOWN are not automatically operating failures','Skipped latest runs and their undiscovered prior attempts are outside the enumerated terminal-failure scope','Log enum extraction is not full semantic root cause verification; unknown cases remain UNVERIFIED','Archived/deleted/expired/unavailable logs cannot be recovered by this audit','Source snapshot only covers retained results at the recorded source commit, not deleted historical files or all external private stores','Original research exceptions already discarded cannot be reconstructed; no operational reruns were performed'],
 operationalChanges:0,operationalReplays:0};
scope.artifacts=fs.readdirSync(out).filter(f=>f!=='scope.json').map(file=>({file,bytes:fs.statSync(path.join(out,file)).size,sha256:createHash('sha256').update(fs.readFileSync(path.join(out,file))).digest('hex')}));
fs.writeFileSync(path.join(out,'scope.json'),JSON.stringify(scope,null,2)+'\n');console.log(JSON.stringify(scope));
