import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {setTimeout as sleep} from 'node:timers/promises';
import {authenticateContinuousJob,continueJob,marker} from '../orchestration/continuous-job.mjs';
import {UNIVERSAL_JOB_SCHEMA_V2,authenticateUniversalJobV2,continueUniversalJobV2} from '../orchestration/universal-job-v2.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const sourceRepo='ansqhd5774-Choi/zgmini';
const fail=code=>{throw Object.assign(Error(code),{code});};
export function formatOrchestrationGuidance(receipt){
 const wfUrl=`https://github.com/${repo}/actions/workflows/event-orchestration.yml`;
 const reqLine=receipt.requestIssue?`\n- 연결 실행 이슈: https://github.com/${repo}/issues/${receipt.requestIssue}`:'';
 const stage=receipt.stage??'UNKNOWN',code=receipt.code??'UNKNOWN',progress=receipt.progress??0,kind=receipt.kind??'controller-update';
 const firstFail=receipt.firstFail&&receipt.firstFail!=='NONE'?receipt.firstFail:null;
 if(receipt.status==='SUCCESS'){
  const sha=receipt.installedCoreSha??receipt.headSha??'확인 필요';
  return `> **✅ 공용 자동화 완료 (\`event-orchestration.yml\`, ${progress}%)**\n>\n> - 유형: \`${kind}\` · 단계: \`${stage}\` · 코드: \`${code}\`\n> - 반영 SHA: \`${sha}\`${reqLine}\n> - 실행 이력: ${wfUrl}\n> - 안내: 자동 후속 처리가 완료되었습니다. 동일 작업을 재실행하지 마세요.\n`;
 }
 if(receipt.status==='FAILED'||receipt.status==='BLOCKED'){
  return `> **🔴 공용 자동화 중단 — 작업자 개입 필요 (\`event-orchestration.yml\`, ${progress}%)**\n>\n> - 유형: \`${kind}\` · 중단 단계(\`firstFail\`): \`${firstFail??stage}\` · 코드: \`${code}\`${reqLine}\n> - 실행 이력: ${wfUrl}\n> - 조치: 아래 JSON의 \`firstFail\`·\`code\` 원인을 확인해 수정한 뒤 실패 단계부터 재개하세요. 원인 해결 전 중복 요청·임의 해제는 금지됩니다.\n`;
 }
 if(code==='WAITING_INSTALL_LOCK'){
  return `> **⏳ 공용 자동화 설치 잠금 대기 중 — 작업자 수동 개입 금지 (\`event-orchestration.yml\`, ${progress}%)**\n>\n> - 유형: \`${kind}\` · 단계: \`${stage}\` · 코드: \`${code}\`${reqLine}\n> - 실행 이력: ${wfUrl}\n> - 다음 자동 트리거: 선행 설치 잠금이 해제되면 \`event-orchestration.yml\`이 자동으로 이어서 실행합니다.\n> - **금지 사항**: 누락으로 오인해 중복 이슈/PR 생성, 라벨·제목 수동 변경, 설치 재요청, 승인 JSON 해제·수정을 하지 마세요.\n`;
 }
 const nextTrigger=stage==='PREIMAGE'?'Preimage(A) 검증 댓글 등록 시 자동 재개':stage==='INSTALL'?'`results/maintenance-*.json` 결과 커밋 시 자동 재개':stage==='VERIFY'?'`#8074` 관측·배포 확인 시 자동 재개':'다음 GitHub 이벤트 도착 시 자동 재개';
 return `> **🟢 공용 자동화 진행 중 — 작업자 수동 개입 금지 (\`event-orchestration.yml\`, ${progress}%)**\n>\n> - 유형: \`${kind}\` · 현재 단계: \`${stage}\` · 코드: \`${code}\`${reqLine}\n> - 다음 자동 트리거: ${nextTrigger}\n> - 실행 이력: ${wfUrl}\n> - **금지 사항**: \`observationWindowEnded: true\` 또는 \`RUNNING\` 상태는 정상 대기입니다. 중복 이슈/PR 생성, 라벨·제목 수동 변경, 재설치, 승인 JSON 해제·수정을 하지 마세요. \`FAILED\`/\`BLOCKED\`일 때만 개입합니다.\n`;
}
export function createGithubOrchestrationPorts({token=process.env.GITHUB_TOKEN,sourceToken=process.env.ZGMINI_ORCHESTRATION_TOKEN||process.env.GITHUB_TOKEN,fetchImpl=fetch,run=execFileSync,environment=process.env}={}){
 const apiFor=(targetRepo,authToken)=>async(route,method='GET',body)=>{
  if(!authToken)fail('ORCHESTRATION_AUTH_UNAVAILABLE');
  const r=await fetchImpl(`https://api.github.com/repos/${targetRepo}/${route}`,{method,redirect:'error',headers:{Authorization:'Bearer '+authToken,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Object.assign(Error('GITHUB_HTTP_'+r.status),{code:'GITHUB_HTTP_'+r.status,status:r.status});
  return r.status===204?null:r.json();
 };
 const api=apiFor(repo,token);
 const sourceApi=apiFor(sourceRepo,sourceToken);
 const content=async(p,ref)=>{
  if(!/^(?:approvals\/orchestration\/[1-9][0-9]*\.json|approvals\/controller-updates\/[a-f0-9]{40}\.json|approvals\/writer-(?:preimage|effects)\/[a-z0-9-]+\.json|results\/maintenance-[a-z0-9-]+\.json|\.github\/workflows\/event-orchestration\.yml)$/.test(p)||!(ref==='main'||/^[a-f0-9]{40}$/.test(ref)))fail('ORCHESTRATION_READ_SCOPE_DENIED');
  const f=await api(`contents/${p}?ref=${ref}`);
  if(f.type!=='file'||f.encoding!=='base64'||typeof f.content!=='string')fail('ORCHESTRATION_BLOB_UNVERIFIED');
  const b=Buffer.from(f.content.replace(/\s/g,''),'base64');
  if(createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex')!==f.sha)fail('ORCHESTRATION_BLOB_HASH_MISMATCH');
  return {bytes:b,sha:f.sha};
 };
 const bytes=async(p,r)=>(await content(p,r)).bytes;
 const trustedWorkflow=async()=>{
  if(environment.GITHUB_REPOSITORY!==repo||environment.GITHUB_REF!=='refs/heads/main'&&environment.GITHUB_EVENT_NAME!=='workflow_run'||!/^[a-f0-9]{40}$/.test(environment.GITHUB_WORKFLOW_SHA??''))fail('ORCHESTRATION_WORKFLOW_CONTEXT_DENIED');
  return (await content('.github/workflows/event-orchestration.yml',environment.GITHUB_WORKFLOW_SHA)).sha;
 };
 const discover=async()=>{
  try{const rows=await api('contents/approvals/orchestration?ref=main');const ids=rows.filter(r=>r.type==='file'&&/^[1-9][0-9]*\.json$/.test(r.name)).map(r=>r.name.slice(0,-5));const states=await Promise.all(ids.map(id=>api('issues/'+id)));return ids.filter((id,i)=>states[i].state==='open');}
  catch(e){if(e.status===404)return [];throw e;}
 };
 const publish=async receipt=>{
  const prefix=marker(receipt.issue),body=prefix+'\n'+formatOrchestrationGuidance(receipt)+'\n```json\n'+JSON.stringify(receipt,null,2)+'\n```';
  if(body.length>60000)fail('ORCHESTRATION_LEDGER_TOO_LARGE');
  const matches=[];
  for(let p=1;p<=20;p++){
   const rows=await api(`issues/${receipt.issue}/comments?per_page=100&page=${p}`);
   matches.push(...rows.filter(c=>c.body?.startsWith(prefix)&&[41898282,327938088].includes(c.user?.id)));
   if(rows.length<100)break;if(p===20)fail('ORCHESTRATION_LEDGER_DISCOVERY_INCOMPLETE');
  }
  if(matches.length>1)fail('ORCHESTRATION_LEDGER_AMBIGUOUS');
  if(matches[0]?.body===body)return {changed:false};
  const written=matches[0]?await api(`issues/comments/${matches[0].id}`,'PATCH',{body}):await api(`issues/${receipt.issue}/comments`,'POST',{body});
  const verified=await api(`issues/comments/${written.id}`);
  if(verified.body!==body||![41898282,327938088].includes(verified.user?.id))fail('ORCHESTRATION_LEDGER_READBACK_UNVERIFIED');
  return {changed:true};
 };
 return {get:api,getSourceRepo:sourceApi,bytes,content,discover,trustedWorkflow,publish,
  merge:async(n,head)=>{const r=await api(`pulls/${n}/merge`,'PUT',{sha:head,merge_method:'merge'});if(!r.merged)fail('SOURCE_MERGE_NOT_VERIFIED');},
  mergeSource:async(n,head)=>{const r=await sourceApi(`pulls/${n}/merge`,'PUT',{sha:head,merge_method:'merge'});if(!r.merged)fail('SOURCE_MERGE_NOT_VERIFIED');},
  activate:n=>api(`issues/${n}`,'PATCH',{title:'pc-controller-update',labels:['pc-maintenance','pc-independent']}),
  activatePreimage:n=>api(`issues/${n}`,'PATCH',{title:'pc-job',labels:['pc-job']}),
  activateNativeB:n=>api(`issues/${n}`,'PATCH',{title:'pc-writer-source-install',labels:['pc-maintenance','pc-writer-b-install','pc-independent']}),
  fetchJson:async url=>{const r=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Object.assign(Error('LIVE_HTTP_'+r.status),{code:'LIVE_HTTP_'+r.status});return r.json();},
  close:n=>api(`issues/${n}`,'PATCH',{state:'closed',state_reason:'completed'}),
  buildSource:async j=>{
   const {collectChangedFiles,verifyRelativeClosure}=await import('../orchestration/dependency-and-effect-builder.mjs');
   const git=args=>run('git',['-c','core.fsmonitor=false','--no-optional-locks',...args],{encoding:null,maxBuffer:32*1024*1024,timeout:60000,windowsHide:true,stdio:['ignore','pipe','pipe']});
   git(['fetch','--no-tags','origin',j.source.baseSha,j.source.headSha]);
   const files=collectChangedFiles({base:j.source.baseSha,target:j.source.headSha,gitBuffer:git});
   const imports=await verifyRelativeClosure({files,readTarget:p=>git(['show',j.source.headSha+':'+p])});
   const result={schema:'ZGMINI_ORCHESTRATION_SOURCE_MANIFEST_V1',sourceSha:j.source.headSha,baseSha:j.source.baseSha,files,imports};
   if(j.installation.files!==undefined){
    const {installedSha,targetSha}=j.installation;
    git(['fetch','--no-tags','origin',installedSha,targetSha]);
    const installFiles=collectChangedFiles({base:installedSha,target:targetSha,gitBuffer:git});
    const readTarget=p=>git(['show',targetSha+':'+p]);
    const {relativeModuleReferences}=await import('../writer-b/import-availability.mjs');
    const reachable=new Set();
    function visit(p){
     if(reachable.has(p))return;
     if(reachable.size>=1024)fail('INSTALLATION_DEPENDENCY_LIMIT');
     reachable.add(p);
     for(const dep of relativeModuleReferences(p,readTarget(p)))visit(dep);
    }
    for(const f of files)visit(f.path);
    for(const f of installFiles){
     if(!reachable.has(f.path))fail('INSTALLATION_DEPENDENCY_UNRELATED');
     if(!files.some(source=>source.path===f.path)){
      if(f.change!=='A'||f.beforeSha256!==null)fail('INSTALLATION_DEPENDENCY_NOT_ABSENT');
      const prior=git(['ls-tree','-z',installedSha,'--',f.path]);
      if(prior.length!==0)fail('INSTALLATION_DEPENDENCY_NOT_ABSENT');
     }
     if(!readTarget(f.path).equals(git(['show',j.source.headSha+':'+f.path])))fail('INSTALLATION_SOURCE_BYTES_MISMATCH');
    }
    const installImports=await verifyRelativeClosure({files:installFiles,readTarget});
    result.installation={installedSha,targetSha,files:installFiles,imports:installImports,dependenciesVerified:true};
   }
   return result;
  }};
}
export async function runContinuousJob(id,ports,{maxPolls=1,delayMs=15000,wait=sleep}={}){
 if(!/^[1-9][0-9]*$/.test(String(id)))fail('JOB_ID_INVALID');
 const raw=await ports.bytes(`approvals/orchestration/${id}.json`,'main'),j=JSON.parse(raw);
 if(String(j.issue)!==String(id))fail('JOB_ID_MISMATCH');
 const isV2=j.schema===UNIVERSAL_JOB_SCHEMA_V2;
 const wfSha=await ports.trustedWorkflow();
 if(isV2)await authenticateUniversalJobV2(j,raw,{...ports,workflowBlobSha:wfSha});
 else await authenticateContinuousJob(j,raw,{...ports,workflowBlobSha:wfSha});
 let result;
 for(let n=0;n<maxPolls;n++){
  if(!(await ports.bytes(`approvals/orchestration/${id}.json`,'main')).equals(raw))fail('JOB_APPROVAL_CHANGED');
  result=isV2?await continueUniversalJobV2(j,ports):await continueJob(j,ports);
  if(result.status!=='RUNNING')return result;
  if(n+1<maxPolls)await wait(delayMs);
 }
 return {...result,observationWindowEnded:true,awaitingEvent:true,automaticEffectRetries:0};
}
async function main(){
 const [mode,arg]=process.argv.slice(2),ports=createGithubOrchestrationPorts();
 if(mode==='discover')return ports.discover();
 if(mode==='run')return runContinuousJob(arg,ports);
 fail('ORCHESTRATION_USAGE');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main().then(r=>{console.log(JSON.stringify(r));if(['FAILED','BLOCKED'].includes(r.status)&&!r.repeatedTerminalSuppressed)process.exitCode=1;}).catch(e=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z][A-Z0-9_]{1,95}$/.test(e.code??'')?e.code:'ORCHESTRATION_ENTRY_UNVERIFIED',automaticEffectRetries:0}));process.exitCode=1;});
}
