import {createHash} from 'node:crypto';
import {continueJob,marker} from './continuous-job.mjs';
import {readSharedObservation} from './installation-evidence.mjs';
import {validateNativeCoreEffect} from '../writer-b/native-core-release.mjs';
import {isScopedWriterPath} from '../writer-b/contract.mjs';

const CONTROL_REPO='ansqhd5774-Choi/zgmini-pc-control';
const SOURCE_REPO='ansqhd5774-Choi/zgmini';
const OWNER=327938088;
const sha=(s,n=40)=>typeof s==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(s);
const hash=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const safeCode=c=>/^[A-Z][A-Z0-9_]{1,95}$/.test(c??'')?c:'ORCHESTRATION_RESULT_UNVERIFIED';
const STAGES={
 'controller-update':['CI','MERGE','EFFECT','INSTALL','VERIFY','COMPLETE'],
 'native-core-b':['PREIMAGE','EFFECT','INSTALL','VERIFY','COMPLETE'],
 'web-cloudflare':['CI','MERGE','VERIFY','COMPLETE'],
};
export const UNIVERSAL_JOB_SCHEMA_V2='ZGMINI_EVENT_ORCHESTRATION_JOB_V2';
export {marker};

export function validateUniversalJobV2(j){
 need(j?.schema===UNIVERSAL_JOB_SCHEMA_V2&&['controller-update','native-core-b','web-cloudflare'].includes(j.kind),'JOB_V2_KIND_INVALID');
 need(Number.isSafeInteger(j.issue)&&j.issue>0&&Number.isSafeInteger(j.approvalPr)&&j.approvalPr>0,'JOB_SCOPE_INVALID');
 need(sha(j.workflowBlobSha)&&typeof j.closeOnSuccess==='boolean','JOB_V2_META_INVALID');
 if(j.kind==='controller-update'){
  need(j.controllerJob?.schema==='ZGMINI_EVENT_ORCHESTRATION_JOB_V1'&&j.controllerJob.issue===j.issue,'CONTROLLER_SUBJOB_INVALID');
  return j;
 }
 need(j.source?.repository===SOURCE_REPO&&sha(j.source.sourceSha),'SOURCE_V2_INVALID');
 if(j.kind==='native-core-b'){
  const p=j.preimage,e=j.effect,b=j.install;
  need(Number.isSafeInteger(p?.issue)&&p.issue>0&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(p.requestId??'')&&/^approvals\/writer-preimage\/[a-z0-9-]+\.json$/.test(p.manifestPath??'')&&sha(p.manifestSha256,64),'PREIMAGE_V2_INVALID');
  const expectedEffectPath=p.manifestPath.replace('/writer-preimage/','/writer-effects/');
  need(e?.path===expectedEffectPath&&sha(e.sha256,64),'EFFECT_V2_PATH_INVALID');
  need(Number.isSafeInteger(b?.issue)&&b.issue>0&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(b.requestId??''),'NATIVE_B_V2_INVALID');
  if(j.files!==undefined){
   need(Array.isArray(j.files)&&j.files.length>0&&j.files.length<=32&&j.files.every(f=>isScopedWriterPath(f.path)&&['A','M'].includes(f.change)),'NATIVE_FILES_V2_INVALID');
  }
 }
 if(j.kind==='web-cloudflare'){
  need(Number.isSafeInteger(j.source.pr)&&j.source.pr>0&&sha(j.source.headSha),'WEB_PR_V2_INVALID');
  if(j.source.workflowId!==undefined)need(Number.isSafeInteger(j.source.workflowId)&&j.source.workflowId>0,'WEB_WORKFLOW_ID_INVALID');
 }
 if(j.cloudflare!==undefined){
  need(typeof j.cloudflare.checkName==='string'&&j.cloudflare.checkName.length>0,'CLOUDFLARE_CHECK_INVALID');
 }
 if(j.liveApi!==undefined){
  need(typeof j.liveApi.url==='string'&&/^https:\/\/zgmini\.kr\//.test(j.liveApi.url),'LIVE_API_URL_INVALID');
 }
 return j;
}

export async function authenticateUniversalJobV2(j,raw,{get,bytes,workflowBlobSha}){
 validateUniversalJobV2(j);
 need(workflowBlobSha===j.workflowBlobSha,'WORKFLOW_SOURCE_MISMATCH');
 const pr=await get(`pulls/${j.approvalPr}`);
 need(pr.merged===true&&pr.user?.id===OWNER&&pr.merged_by?.id===OWNER&&pr.base?.ref==='main'&&pr.base?.repo?.full_name===CONTROL_REPO&&sha(pr.merge_commit_sha),'OWNER_JOB_APPROVAL_REQUIRED');
 const approved=await bytes(`approvals/orchestration/${j.issue}.json`,pr.merge_commit_sha);
 need(approved.equals(raw),'OWNER_JOB_BYTES_CHANGED');
 return true;
}

function parsePreimageReceiptFromComments(comments,requestId){
 for(const c of [...(comments??[])].reverse()){
  const body=c?.body??'';
  if(!body.includes(requestId))continue;
  const m=body.match(/```json\s*([\s\S]*?)\s*```/);
  if(!m)continue;
  try{
   const parsed=JSON.parse(m[1]);
   if(parsed?.schema==='ZGMINI_PC_RESULT_V1'&&parsed.requestId===requestId&&parsed.operation==='writer-install-preimage-readonly')return parsed;
  }catch{}
 }
 return null;
}

async function isInstallLockBusy(get){
 try{
  const obs=await readSharedObservation((repo,n)=>get(`issues/${n}`));
  const active=obs.items.find(i=>i.id===20);
  if(active?.status==='VALID'&&Number(active.value?.activeInstallProcessCount)>0)return {busy:true,obs};
  return {busy:false,obs};
 }catch{
  return {busy:false,obs:null};
 }
}

async function verifyCloudflareCheck({getSourceRepo,sourceSha,checkName}){
 const data=await getSourceRepo(`commits/${sourceSha}/check-runs`);
 const runs=(data?.check_runs??[]).filter(r=>r.name===checkName||r.name?.startsWith(checkName));
 const latest=runs.sort((a,b)=>(b.id??0)-(a.id??0))[0];
 if(!latest||latest.status!=='completed')return {status:'PENDING'};
 if(latest.conclusion!=='success')return {status:'FAILED',url:latest.html_url??null};
 return {status:'PASS',name:latest.name,url:latest.html_url??null};
}

async function verifyLiveApi({fetchJson,liveApi}){
 const body=await fetchJson(liveApi.url);
 if(liveApi.expectedModelVersion&&body?.modelVersion!==liveApi.expectedModelVersion)return {status:'PENDING',actualModelVersion:body?.modelVersion??null};
 if(liveApi.expectedStatus&&body?.overall?.status!==liveApi.expectedStatus)return {status:'PENDING',actualStatus:body?.overall?.status??null};
 return {status:'PASS',modelVersion:body?.modelVersion??null,overallStatus:body?.overall?.status??null,updatedAt:body?.updatedAt??null};
}

export async function continueUniversalJobV2(j,ports){
 const {get,bytes,publish,close,now=Date.now}=ports;
 validateUniversalJobV2(j);
 const order=STAGES[j.kind];
 let stage=order[0],deliveryFailed=false;
 const evidence={kind:j.kind};
 const report=async(status,code,extra={})=>{
  const r={schema:'ZGMINI_EVENT_ORCHESTRATION_RECEIPT_V1',issue:j.issue,kind:j.kind,headSha:j.source?.sourceSha??j.controllerJob?.source?.headSha,status,stage,code:safeCode(code),firstFail:status==='FAILED'||status==='BLOCKED'?stage:'NONE',progress:status==='SUCCESS'?100:Math.min(90,Math.round(order.indexOf(stage)*100/(order.length-1))),...extra,evidence};
  let pub;
  try{pub=await publish(r);}catch(e){deliveryFailed=true;throw e;}
  const suppressed=(status==='FAILED'||status==='BLOCKED')&&pub?.changed===false;
  return {...r,...(suppressed?{repeatedTerminalSuppressed:true}:{})};
 };
 try{
  const business=await get(`issues/${j.issue}`);
  if(business.state==='closed')return {status:'SKIPPED',code:'BUSINESS_ALREADY_CLOSED',issue:j.issue,kind:j.kind,executionAsserted:false};

  if(j.kind==='controller-update'){
   const lock=await isInstallLockBusy(get);
   if(lock.busy){stage='INSTALL';return report('RUNNING','WAITING_INSTALL_LOCK',{requestIssue:j.controllerJob.installation.issue});}
   const res=await continueJob(j.controllerJob,ports);
   if((res.status==='FAILED'||res.status==='BLOCKED')&&res.repeatedTerminalSuppressed===true)return res;
   return res;
  }

  if(j.kind==='native-core-b'){
   // 1. PREIMAGE (A)
   stage='PREIMAGE';
   const aIssue=await get(`issues/${j.preimage.issue}`);
   const aComments=await get(`issues/${j.preimage.issue}/comments?per_page=100`);
   let aReceipt=parsePreimageReceiptFromComments(aComments,j.preimage.requestId);
   if(!aReceipt){
    need(aIssue.state==='open','PREIMAGE_ISSUE_NOT_OPEN');
    const aLabels=(aIssue.labels??[]).map(l=>typeof l==='string'?l:l.name);
    if(!(aIssue.title==='pc-job'&&aLabels.includes('pc-job'))){
     need(aIssue.title===`orchestration-preimage-${j.issue}`,'STAGED_PREIMAGE_TITLE_MISMATCH');
     need(aIssue.user?.id===OWNER,'OWNER_PREIMAGE_REQUIRED');
     await ports.activatePreimage(j.preimage.issue);
     const check=await get(`issues/${j.preimage.issue}`);
     need(check.body===aIssue.body&&check.title==='pc-job'&&check.labels.some(x=>(x.name??x)==='pc-job'),'PREIMAGE_ACTIVATION_UNVERIFIED');
    }
    return report('RUNNING','PREIMAGE_PENDING',{preimageIssue:j.preimage.issue});
   }
   if(aReceipt.status!=='PASS')return report(aReceipt.status==='BLOCKED'?'BLOCKED':'FAILED',aReceipt.code??'PREIMAGE_FAILED',{preimageIssue:j.preimage.issue});
   need(aReceipt.code==='WRITER_APPROVED_PREIMAGE_READONLY'&&aReceipt.protectedStateUnchanged===true&&aReceipt.operationalWrites===0&&sha(aReceipt.actualExecutionSha),'PREIMAGE_RECEIPT_UNVERIFIED');
   evidence.preimage={issue:j.preimage.issue,requestId:j.preimage.requestId,actualExecutionSha:aReceipt.actualExecutionSha};

   // 2. EFFECT 1:1 scope guard (prevents WRITER_NATIVE_INDEPENDENT_SCOPE_STOP)
   stage='EFFECT';
   const scopeBytes=await bytes(j.preimage.manifestPath,'main');
   need(hash(scopeBytes)===j.preimage.manifestSha256,'PREIMAGE_MANIFEST_HASH_MISMATCH');
   const scope=JSON.parse(scopeBytes.toString('utf8'));
   const effectBytes=await bytes(j.effect.path,'main');
   need(hash(effectBytes)===j.effect.sha256,'EFFECT_BYTES_HASH_MISMATCH');
   const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
   need(effect.candidateSourceSha===j.source.sourceSha&&effect.preimageIssueNumber===j.preimage.issue&&effect.preimageRequestId===j.preimage.requestId&&effect.preimageManifestPath===j.preimage.manifestPath&&effect.preimageManifestSha256===j.preimage.manifestSha256&&effect.preimageExecutionSha===aReceipt.actualExecutionSha,'EFFECT_PREIMAGE_BINDING_MISMATCH');
   need(effect.files.every(f=>scope.files.some(s=>s.path===f.path)),'EFFECT_PREIMAGE_SCOPE_MISMATCH');
   evidence.effect={path:j.effect.path,sha256:j.effect.sha256,fileCount:effect.files.length};

   // 3. INSTALL (Native Core B) with lock buffering
   stage='INSTALL';
   const resultPath=`results/maintenance-${j.install.requestId}.json`;
   let bReceipt=null;
   try{bReceipt=JSON.parse((await bytes(resultPath,'main')).toString('utf8'));}catch(e){if(e.status!==404)throw e;}
   if(!bReceipt){
    const lock=await isInstallLockBusy(get);
    if(lock.busy)return report('RUNNING','WAITING_INSTALL_LOCK',{requestIssue:j.install.issue});
    const bIssue=await get(`issues/${j.install.issue}`);
    need(bIssue.state==='open','NATIVE_B_ISSUE_NOT_OPEN');
    const bLabels=(bIssue.labels??[]).map(l=>typeof l==='string'?l:l.name);
    const active=bIssue.title==='pc-writer-source-install'&&['pc-maintenance','pc-writer-b-install','pc-independent'].every(l=>bLabels.includes(l));
    if(!active){
     need(bIssue.title===`orchestration-native-b-${j.issue}`,'STAGED_NATIVE_B_TITLE_MISMATCH');
     need(bIssue.user?.id===OWNER,'OWNER_NATIVE_B_REQUIRED');
     const bBody=JSON.parse(bIssue.body);
     need(bBody.requestId===j.install.requestId&&bBody.preimageIssueNumber===j.preimage.issue&&bBody.effectSha256===j.effect.sha256,'OWNER_NATIVE_B_SCOPE_MISMATCH');
     await ports.activateNativeB(j.install.issue);
     const check=await get(`issues/${j.install.issue}`);
     need(check.body===bIssue.body&&check.title==='pc-writer-source-install'&&['pc-maintenance','pc-writer-b-install','pc-independent'].every(l=>check.labels.some(x=>(x.name??x)===l)),'NATIVE_B_ACTIVATION_UNVERIFIED');
    }
    return report('RUNNING','NATIVE_B_PENDING',{requestIssue:j.install.issue});
   }
   need(bReceipt.requestId===j.install.requestId,'NATIVE_B_RECEIPT_SCOPE_MISMATCH');
   if(bReceipt.status!=='SUCCEEDED'){
    if(bReceipt.code==='WRITER_NATIVE_CONTROLLER_INSTALL_ACTIVE'){
     return report('RUNNING','WAITING_INSTALL_LOCK',{requestIssue:j.install.issue,lastBlockedCode:bReceipt.code});
    }
    return report(bReceipt.status==='BLOCKED'?'BLOCKED':'FAILED',bReceipt.code??'NATIVE_B_FAILED',{requestIssue:j.install.issue});
   }
   need(bReceipt.code==='WRITER_NATIVE_CORE_REGISTERED'&&sha(bReceipt.writerSourceSha),'NATIVE_B_RECEIPT_UNVERIFIED');
   const installedCoreSha=bReceipt.writerSourceSha;
   evidence.installation={issue:j.install.issue,requestId:bReceipt.requestId,installedCoreSha,manifestSha256:bReceipt.writerManifestSha256??null};

   // 4. VERIFY (#8074 + optional Cloudflare + optional live API)
   stage='VERIFY';
   const obs=await readSharedObservation((repo,n)=>get(`issues/${n}`));
   const at=Date.parse(obs.observedAt);
   if(now()-at>900000||at>now())return report('RUNNING','FRESH_OBSERVATION_PENDING');
   const core=obs.items.find(i=>i.id===8)?.value;
   if(core?.coreReleaseSha!==installedCoreSha)return report('RUNNING','CORE_SELECTION_OBSERVATION_PENDING');
   if(j.verification?.requireCoreRun!==false){
    if(core.lastCompletedCheckoutSha!==installedCoreSha)return report('RUNNING','CORE_FIRST_RUN_PENDING',{installedCoreSha});
    need(core.publicationExit===0&&core.marketStatus===(j.verification?.marketStatus??'VERIFIED')&&Array.isArray(core.marketFailures)&&core.marketFailures.length===0,'CORE_PUBLICATION_UNVERIFIED');
   }
   evidence.operation={observedAt:obs.observedAt,coreReleaseSha:core.coreReleaseSha,lastCompletedCheckoutSha:core.lastCompletedCheckoutSha,publicationExit:core.publicationExit,marketStatus:core.marketStatus};
   if(j.cloudflare){
    const cf=await verifyCloudflareCheck({getSourceRepo:ports.getSourceRepo,sourceSha:j.source.sourceSha,checkName:j.cloudflare.checkName});
    if(cf.status==='PENDING')return report('RUNNING','CLOUDFLARE_DEPLOY_PENDING');
    if(cf.status==='FAILED')return report('FAILED','CLOUDFLARE_DEPLOY_FAILED',{url:cf.url});
    evidence.cloudflare=cf;
   }
   if(j.liveApi){
    const apiRes=await verifyLiveApi({fetchJson:ports.fetchJson,liveApi:j.liveApi});
    if(apiRes.status==='PENDING')return report('RUNNING','LIVE_API_UPDATE_PENDING',{actual:apiRes});
    evidence.liveApi=apiRes;
   }

   // 5. COMPLETE
   stage='COMPLETE';
   await report('SUCCESS','APPROVED_JOB_COMPLETED',{requestIssue:j.install.issue,installedCoreSha});
   if(j.closeOnSuccess){
    await close(j.issue);
    need((await get(`issues/${j.issue}`)).state==='closed','CLOSE_READBACK_UNVERIFIED');
   }
   return {status:'SUCCESS',code:'APPROVED_JOB_COMPLETED',issue:j.issue,kind:j.kind,installedCoreSha};
  }

  // kind === 'web-cloudflare'
  stage='CI';
  const pr=await ports.getSourceRepo(`pulls/${j.source.pr}`);
  need(pr.user?.id===OWNER&&pr.head?.sha===j.source.headSha&&pr.base?.ref==='main'&&pr.base?.repo?.full_name===SOURCE_REPO,'STALE_OR_FOREIGN_WEB_PR');
  let targetSha=pr.merged?pr.merge_commit_sha:j.source.headSha;
  if(!pr.merged&&j.source.workflowId){
   const list=await ports.getSourceRepo(`actions/workflows/${j.source.workflowId}/runs?event=pull_request&head_sha=${j.source.headSha}&per_page=100`);
   const run=(list?.workflow_runs??[]).filter(r=>r.head_sha===j.source.headSha&&r.workflow_id===j.source.workflowId).sort((a,b)=>b.id-a.id)[0];
   if(!run||run.status!=='completed')return report('RUNNING','SOURCE_CI_PENDING');
   if(run.conclusion!=='success')return report('FAILED','SOURCE_CI_FAILED',{runId:run.id});
   evidence.ci={runId:run.id,headSha:j.source.headSha};
  }
  stage='MERGE';
  if(!pr.merged){
   if(!ports.mergeSource)return report('RUNNING','SOURCE_MERGE_PENDING');
   await ports.mergeSource(j.source.pr,j.source.headSha);
   const after=await ports.getSourceRepo(`pulls/${j.source.pr}`);
   need(after.merged===true&&sha(after.merge_commit_sha),'SOURCE_MERGE_NOT_VERIFIED');
   targetSha=after.merge_commit_sha;
  }
  evidence.mergeSha=targetSha;
  stage='VERIFY';
  if(j.cloudflare){
   const cf=await verifyCloudflareCheck({getSourceRepo:ports.getSourceRepo,sourceSha:targetSha,checkName:j.cloudflare.checkName});
   if(cf.status==='PENDING')return report('RUNNING','CLOUDFLARE_DEPLOY_PENDING');
   if(cf.status==='FAILED')return report('FAILED','CLOUDFLARE_DEPLOY_FAILED',{url:cf.url});
   evidence.cloudflare=cf;
  }
  if(j.liveApi){
   const apiRes=await verifyLiveApi({fetchJson:ports.fetchJson,liveApi:j.liveApi});
   if(apiRes.status==='PENDING')return report('RUNNING','LIVE_API_UPDATE_PENDING',{actual:apiRes});
   evidence.liveApi=apiRes;
  }
  stage='COMPLETE';
  await report('SUCCESS','APPROVED_JOB_COMPLETED',{mergeSha:targetSha});
  if(j.closeOnSuccess){
   await close(j.issue);
   need((await get(`issues/${j.issue}`)).state==='closed','CLOSE_READBACK_UNVERIFIED');
  }
  return {status:'SUCCESS',code:'APPROVED_JOB_COMPLETED',issue:j.issue,kind:j.kind,mergeSha:targetSha};
 }catch(e){
  if(deliveryFailed)return {status:'BLOCKED',stage,code:'ORCHESTRATION_LEDGER_DELIVERY_UNVERIFIED',issue:j.issue,kind:j.kind,automaticEffectRetries:0};
  return report('BLOCKED',e.code??e.message??'ORCHESTRATION_STEP_UNVERIFIED');
 }
}
