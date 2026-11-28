import {createHash} from 'node:crypto';
import {parseHandoff,fingerprintHandoff} from './contract.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control', OWNER='ansqhd5774-Choi', BOT='github-actions[bot]';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const SHA40=/^[a-f0-9]{40}$/, SHA64=/^[a-f0-9]{64}$/;
const CODE=/^WRITER_B_[A-Z0-9_]{1,70}$/;
const MANIFEST=/^approvals\/writer-updates\/[a-z0-9][a-z0-9._-]{0,95}\.json$/;
const digest=x=>createHash('sha256').update(x).digest('hex');
const stop=x=>{throw Error('NATIVE_WRITER_B_INTAKE_'+x);};
const positive=x=>Number.isSafeInteger(x)&&x>0;
function line(txt,key,value){const xs=txt.split(/\r?\n/).filter(x=>x.startsWith(key+'='));if(xs.length!==1||xs[0]!==key+'='+value)stop('TXT_PAIR_MISMATCH');}
export function verifyNativeWriterBFailureEvidence({event,reportJson,reportTxt}={}){
 const run=event?.workflow_run;
 if(event?.action!=='completed'||event.repository?.id!==1442936296||event.repository.full_name!==REPO||
  run?.name!=='ZGMINI CI Native Writer B Receiver Admission'||run.event!=='workflow_dispatch'||
  run.actor?.login!==BOT||run.head_repository?.id!==1442936296||run.head_repository?.full_name!==REPO||
  run.head_branch!=='main'||!SHA40.test(run.head_sha??'')||!positive(run.id)||run.run_attempt!==1||
  run.status!=='completed'||run.conclusion!=='failure')stop('EVENT_NOT_ALLOWED');
 let r;try{r=typeof reportJson==='string'?JSON.parse(reportJson):reportJson;}catch{stop('JSON_INVALID');}
 if(!r||r.schema!=='ZGMINI_CI_NATIVE_WRITER_B_FAILURE_V1'||String(r.runId)!==String(run.id)||
  r.attempt!==1||!['preflight','execute'].includes(r.stage)||
  r.status!==(r.stage==='preflight'?'WRITER_B_SETUP_STOP':'WRITER_B_STATE_UNKNOWN')||
  r.installEffect!==(r.stage==='preflight'?'NOT_STARTED':'UNVERIFIED')||
  r.retry!=='READ_ONLY_RECONCILE_NO_REEXECUTE'||!CODE.test(r.code??'')||
  !UUID.test(r.requestId??'')||!SHA64.test(r.requestSha256??'')||!SHA64.test(r.approvalSha256??'')||
  !SHA64.test(r.effectKey??'')||! /^[1-9][0-9]{0,18}$/.test(r.sourceRunId??'')||r.sourceAttempt!=='1'||
  !MANIFEST.test(r.approvalManifestPath??'')||!SHA64.test(r.approvalManifestSha256??'')||
  !SHA40.test(r.candidateSourceSha??'')||r.controlSourceSha!==run.head_sha)stop('REPORT_IDENTITY_INVALID');
 if(r.effectKey!==digest(Buffer.from(JSON.stringify(['B_WRITER_SOURCE',r.approvalSha256,r.requestSha256]))))stop('EFFECT_KEY_MISMATCH');
 if(typeof reportTxt!=='string'||Buffer.byteLength(reportTxt)>4096)stop('TXT_INVALID');
 for(const [k,v] of [['RUN_ID',String(run.id)],['STAGE',r.stage],['STATUS',r.status],['CODE',r.code],
  ['REQUEST_ID',r.requestId],['REQUEST_SHA256',r.requestSha256],['APPROVAL_SHA256',r.approvalSha256],
  ['EFFECT_KEY',r.effectKey],['SOURCE_RUN_ID',r.sourceRunId],['SOURCE_ATTEMPT','1'],
  ['MANIFEST_PATH',r.approvalManifestPath],['MANIFEST_SHA256',r.approvalManifestSha256],
  ['CANDIDATE_SOURCE_SHA',r.candidateSourceSha],['CONTROL_SOURCE_SHA',r.controlSourceSha],
  ['INSTALL_EFFECT',r.installEffect],['RETRY','READ_ONLY_RECONCILE_NO_REEXECUTE']])line(reportTxt,k,v);
 return Object.freeze({runId:run.id,stage:r.stage,status:r.status,code:r.code,installEffect:r.installEffect,
  retry:r.retry,requestId:r.requestId,requestSha256:r.requestSha256,approvalSha256:r.approvalSha256,
  effectKey:r.effectKey,sourceRunId:r.sourceRunId,approvalManifestPath:r.approvalManifestPath,
  approvalManifestSha256:r.approvalManifestSha256,candidateSourceSha:r.candidateSourceSha,
  controlSourceSha:r.controlSourceSha});
}
export function prepareNativeWriterBFailureHandoff({evidence,originIssue,manifestBytes}={}){
 if(!evidence||!originIssue||originIssue.repository!==REPO||!positive(originIssue.number)||
  originIssue.user?.login!==OWNER||originIssue.title!=='pc-writer-source-install'||
  !Array.isArray(originIssue.labels)||!originIssue.labels.some(x=>x.name==='pc-writer-b-install')||
  typeof originIssue.body!=='string'||originIssue.body.length>8192)stop('ORIGIN_ISSUE_NOT_AUTHORIZED');
 let q,m;try{q=JSON.parse(originIssue.body);}catch{stop('ORIGIN_JSON_INVALID');}
 if(q?.schema!=='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'||q.requestId!==evidence.requestId||
  q.controlRepository!==REPO||q.operation!=='pc-writer-source-install'||
  q.approvalManifestPath!==evidence.approvalManifestPath||q.approvalManifestSha256!==evidence.approvalManifestSha256||
  typeof q.chatId!=='string'||! /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(q.chatId))stop('ORIGIN_REQUEST_MISMATCH');
 if(!Buffer.isBuffer(manifestBytes)||manifestBytes.length<2||manifestBytes.length>131072||
  digest(manifestBytes)!==evidence.approvalManifestSha256)stop('MANIFEST_BYTES_MISMATCH');
 try{m=JSON.parse(manifestBytes.toString('utf8'));}catch{stop('MANIFEST_JSON_INVALID');}
 if(m?.schema!=='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1'||m.status!=='APPROVED_B'||
  m.scope!=='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY'||m.runCount!==1||m.candidateSourceSha!==evidence.candidateSourceSha)
  stop('MANIFEST_SCOPE_MISMATCH');
 const incidentId='handoff-'+digest(JSON.stringify([REPO,originIssue.number,evidence.requestId,evidence.effectKey,evidence.stage,evidence.code])).slice(0,24);
 const item=parseHandoff(JSON.stringify({schema:'ZGMINI_AGENT_HANDOFF_V1',incidentId,
  origin:{repository:REPO,issueNumber:originIssue.number,requestId:q.requestId,chatId:q.chatId,branch:'main',
   sourceSha:evidence.controlSourceSha,checkpoint:'OTHER'},
  failure:{kind:'COMMON_WRITER',code:evidence.code,lastPass:'NATIVE_RECEIVER_ADMISSION_VERIFIED',
   firstFail:evidence.stage==='preflight'?'NATIVE_WRITER_B_PREFLIGHT':'NATIVE_WRITER_B_EXECUTE_UNKNOWN',
   fileRefs:[evidence.approvalManifestPath],evidenceIssueNumber:originIssue.number}}));
 return Object.freeze({state:'READY_TO_ENQUEUE',incidentId,fingerprint:fingerprintHandoff(item),body:JSON.stringify(item),
  reportStatus:evidence.status,installEffect:evidence.installEffect,stage:evidence.stage,
  originIssueNumber:originIssue.number,automaticPcRetries:0,pcOperationalWrites:0});
}
