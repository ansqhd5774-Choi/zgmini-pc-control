import {createHash} from 'node:crypto';
import {bindProposalJob} from './7057-monitor-receipt-job-binding.mjs';
import {validateIsolatedVerifyRequest} from '../controller/cline-development-isolated-verify.mjs';
const C='ansqhd5774-Choi/zgmini-pc-control',OP='cline-development-isolated-verify';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pos=x=>Number.isSafeInteger(x)&&x>0;
const fail=code=>({status:'BLOCKED',code,productionAuthenticated:false});
// Separate result domain, existing three-component receipt key envelope.
export function identifyIsolatedResult({issue,run,reportBytes,blobSha,comment,executionSha}={}){
 try{
 if(!pos(issue?.number)||issue.repository_url!=='https://api.github.com/repos/'+C||issue.pull_request||issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||issue.title!=='pc-job'||!Array.isArray(issue.labels)||!issue.labels.some(x=>x.name==='pc-job')||typeof issue.body!=='string'||issue.body.length>1048576)return fail('ISSUE_INVALID');
 const q=JSON.parse(issue.body);
 if(q.schema!=='ZGMINI_PC_JOB_V1'||q.operation!==OP||! /^[a-zA-Z0-9-]{1,100}$/.test(q.requestId??'')||validateIsolatedVerifyRequest({schema:'ZGMINI_CLINE_ISOLATED_VERIFY_V1',requestId:q.requestId,sourceRepository:q.sourceRepository,sourceSha:q.sourceSha,targetBranch:q.sourceBranch,allowedFiles:q.allowedFiles,testFiles:q.testFiles,proposal:q.proposal}).status!=='REQUEST_VALID')return fail('REQUEST_INVALID');
 if(!pos(run?.id)||!pos(run.run_attempt)||run.repository?.id!==1442936296||run.repository?.full_name!==C||run.event!=='issues'||!['.github/workflows/pc-job.yml','.github/workflows/pc-job.yml@refs/heads/main'].includes(run.path)||run.display_title!=='ZGMINI PC Job issue #'+issue.number||run.status!=='completed'||run.conclusion!=='success')return fail('RUN_INVALID');
 if(!Buffer.isBuffer(reportBytes)||!reportBytes.length||reportBytes.length>1048576||!sha(blobSha)||createHash('sha1').update('blob '+reportBytes.length+'\0').update(reportBytes).digest('hex')!==blobSha)return fail('REPORT_BYTES');
 const raw=new TextDecoder('utf-8',{fatal:true}).decode(reportBytes),r=JSON.parse(raw),s=r.result,t=s?.testResult,d=s?.developmentStages;
 if(!pos(r.seat)||r.seat>6||comment?.user?.login!=='github-actions[bot]'||comment.issue_url!=='https://api.github.com/repos/'+C+'/issues/'+issue.number||typeof comment.body!=='string'||!comment.body.startsWith('<!-- zgmini-pc-result:'+run.id+':'+run.run_attempt+':'+r.seat+' -->\n')||!comment.body.includes('\nJSON 결과:\n\n```json\n'+raw+'```\n'))return fail('COMMENT_MISMATCH');
 if(r.schema!=='ZGMINI_PC_RESULT_V1'||r.controlRepository!==C||r.operation!==OP||r.jobId!=='run-'+run.id+'-'+run.run_attempt+'-seat-'+r.seat||r.requestId!==q.requestId||r.sourceRepository!==q.sourceRepository||r.sourceBranch!==q.sourceBranch||r.requestedSourceSha!==q.sourceSha||!sha(executionSha)||r.actualExecutionSha!==executionSha||r.returnContract?.status!=='COMPLETE'||r.returnContract?.executionStatusUnchanged!==true||r.reportTransfer?.status!=='TECHNICAL_EVIDENCE')return fail('REPORT_IDENTITY');
 if(r.status!=='PASS'||r.code!=='ISOLATED_APPLY_AND_TEST_PASS'||s?.schema!=='ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1'||s.status!==r.status||s.code!==r.code||s.requestId!==q.requestId||s.sourceSha!==q.sourceSha||s.targetBranch!==q.sourceBranch||s.cleanupVerified!==true||[r,s].some(x=>x.operationalWrites!==0||x.providerCalls!==0||x.d1Writes!==0)||d?.proposal!=='VERIFIED'||d.apply!=='VERIFIED_ISOLATED'||d.test!=='PASS'||d.commitOrPr!=='NOT_EXECUTED'||d.deployment!=='NOT_EXECUTED')return fail('ISOLATED_RESULT_INVALID');
 if(!Array.isArray(s.appliedFiles)||!s.appliedFiles.length||new Set(s.appliedFiles.map(x=>x.path)).size!==s.appliedFiles.length||!s.appliedFiles.every(x=>q.allowedFiles.includes(x.path)&&digest(x.beforeSha256)&&digest(x.afterSha256)))return fail('APPLIED_FILES_INVALID');
 if(t?.executed!==true||t.status!=='PASS'||t.exitCode!==0||!pos(t.total)||!Number.isSafeInteger(t.passed)||t.passed<0||!Number.isSafeInteger(t.skipped)||t.skipped<0||t.failed!==0||t.passed+t.skipped!==t.total)return fail('TEST_RESULT_INVALID');
 const resultSha256=hash(Buffer.concat([Buffer.from('ZGMINI_MONITOR_ISOLATED_RESULT_V1\0'),reportBytes]));
 return {status:'IDENTIFIED',key:q.requestId+'/'+q.sourceSha+'/'+resultSha256,resultSha256,reportSha256:hash(reportBytes),issueNumber:issue.number,runId:run.id,productionAuthenticated:false};
 }catch{return fail('ISOLATED_EVIDENCE_INVALID');}
}
export function bindMonitorJob(input={}){
 let op;try{op=JSON.parse(input.issue.body).operation;}catch{return fail('ISSUE_BODY_INVALID');}
 if(op==='cline-development-proposal')return bindProposalJob(input);
 if(op!==OP)return fail('OPERATION_UNSUPPORTED');
 const r=identifyIsolatedResult(input),e=input.receipt;
 if(r.status!=='IDENTIFIED')return r;
 if(e?.status!=='REOBSERVED'||e.productionAuthenticated!==false||e.key!==r.key||e.issueNumber!==r.issueNumber||e.runId!==r.runId||!/^gmail:[a-zA-Z0-9_-]{1,100}$/.test(e.receiptId??'')||!digest(e.evidenceSha256))return fail('RECEIPT_JOB_MISMATCH');
 return {status:'BOUND',key:r.key,issueNumber:r.issueNumber,runId:r.runId,receiptId:e.receiptId,evidenceSha256:e.evidenceSha256,productionAuthenticated:false};
}
