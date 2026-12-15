import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {acquireInstallLock,createInstallJournal,claimScopedWriterEffect,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
import {awaitNaturalCoreIdle,MAX_CORE_IDLE_WAIT_MS} from './core-idle-window.mjs';
import {coreReadyForMaintenance,coreMaintenanceWindowBlockCode,
 assertInstantCoreIdle,decodeTaskXmlBytes} from './windows-guards.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const OWNER='ansqhd5774-Choi';
const REPOSITORY_ID=1442936296;
const OWNER_ID=327938088;
const TITLE='qfr-r2-sqlite-append-public-once';
const LABEL='pc-writer-b-install';
const SOURCE_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const SOURCE_ZIP_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const R1_SHA='5286287be8773dd8d2d4bdc943e7ee40131d88669c1ec981f4be68a34025879a';
const R2_SHA='9d3cd0296d41baa9d6deb12897b164fe13115eada4df17ed14196d89ed9273d0';
const R3_SHA='4119bba808819a71f58b6d76ccb3872b5151c7c80df666b483f4f871bc075933';
const EXPECTED={
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R1_READONLY.mjs':R1_SHA,
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs':R2_SHA,
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs':R3_SHA
};
const DATA_ROOT='E:/ZGmini/data/pc-writer';
const DB_PATH=path.join(DATA_ROOT,'storage','core.sqlite');
const CYCLE_LOCK=path.join(DATA_ROOT,'local-cycle.lock');
const WRITER_LOCK=path.join(DATA_ROOT,'writer-source-install.lock');
const JOURNAL_ROOT=path.join(DATA_ROOT,'writer-b-install-once');
const EFFECT_SHA=crypto.createHash('sha256').update('ZGMINI_QFR_R2_SQLITE_APPEND_V1|'+SOURCE_ZIP_SHA).digest('hex');
const TASK_NAME='ZGMINI-PC-Local-Core';
const PROBE_RELATIVE='r17-writer-b/r17-b-windows-probe.js';
const NODE='E:/ZGmini/runtime/node.exe';
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const fail=code=>{throw Object.assign(Error(code),{code});};
const exact=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&
 Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);

export function validateQfrPublicRequest(event){
 const issue=event?.issue,repo=event?.repository;
 if(event?.action!=='opened'||event?.repository?.full_name!==CONTROL||
  repo?.id!==REPOSITORY_ID||repo?.owner?.id!==OWNER_ID||repo?.private!==false||
  event?.sender?.login!==OWNER||event?.sender?.id!==OWNER_ID||
  issue?.user?.login!==OWNER||issue?.user?.id!==OWNER_ID||
  issue?.state!=='open'||issue?.pull_request||
  issue?.title!==TITLE||!Number.isSafeInteger(issue?.number)||
  !issue.labels?.some(x=>x?.name===LABEL))
  fail('QFR_PUBLIC_B_REQUEST_IDENTITY_INVALID');
 let body;try{body=JSON.parse(issue.body);}catch{fail('QFR_PUBLIC_B_REQUEST_JSON_INVALID');}
 const keys=['schema','requestId','sourceRepository','sourceSha','expectedSourceSha256'];
 if(!exact(body,keys)||body.schema!=='ZGMINI_QFR_PUBLIC_APPEND_ONCE_V1'||
  !UUID.test(body.requestId??'')||body.sourceRepository!==PRODUCT||
  body.sourceSha!==SOURCE_SHA||body.expectedSourceSha256!==SOURCE_ZIP_SHA)
  fail('QFR_PUBLIC_B_REQUEST_PIN_INVALID');
 return Object.freeze({issueNumber:issue.number,requestId:body.requestId,
  sourceRepository:PRODUCT,sourceSha:SOURCE_SHA,expectedSourceSha256:SOURCE_ZIP_SHA});
}

function fixedBinary(name){
 const root=process.env.SystemRoot||'C:/Windows';
 const table={
  cscript:path.join(root,'System32','cscript.exe'),
  schtasks:path.join(root,'System32','schtasks.exe')
 };
 const value=table[name];
 if(!value||!fs.existsSync(value))fail('QFR_PUBLIC_B_FIXED_BINARY_MISSING');
 return value;
}
function fixedGit(){
 const paths=['C:/Program Files/Git/cmd/git.exe','C:/Program Files/Git/bin/git.exe'];
 const value=paths.find(p=>fs.existsSync(p));
 if(!value)fail('QFR_PUBLIC_B_GIT_RUNTIME_MISSING');
 return value;
}
function run(exe,args,{timeout=30000}={}){
 const r=spawnSync(exe,args,{encoding:'utf8',shell:false,windowsHide:true,
  timeout,maxBuffer:256*1024,stdio:['ignore','pipe','pipe']});
 if(r.error||r.status!==0)fail('QFR_PUBLIC_B_READONLY_HOST_PROBE_FAILED');
 return String(r.stdout??'').trim();
}
function lstatRegular(file,min=1,max=2_000_000_000){
 const st=fs.lstatSync(file);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<min||st.size>max)
  fail('QFR_PUBLIC_B_FILE_SCOPE_INVALID');
 return st;
}
function checkPathScope(){
 for(const dir of ['E:/ZGmini','E:/ZGmini/data','E:/ZGmini/data/pc-writer',
  'E:/ZGmini/data/pc-writer/storage']){
  const st=fs.lstatSync(dir);
  if(!st.isDirectory()||st.isSymbolicLink())fail('QFR_PUBLIC_B_DATA_ROOT_UNTRUSTED');
 }
 const st=lstatRegular(DB_PATH,100);
 const real=fs.realpathSync.native(DB_PATH).toLowerCase();
 if(real!=='e:\\zgmini\\data\\pc-writer\\storage\\core.sqlite')
  fail('QFR_PUBLIC_B_SQLITE_PATH_MISMATCH');
 return {sqliteBytes:st.size};
}
function readTaskXml(){
 const raw=spawnSync(fixedBinary('schtasks'),['/Query','/TN',TASK_NAME,'/XML'],{
  encoding:null,shell:false,windowsHide:true,timeout:30000,maxBuffer:256*1024,
  stdio:['ignore','pipe','pipe']});
 if(raw.error||raw.status!==0||!Buffer.isBuffer(raw.stdout))
  fail('QFR_PUBLIC_B_TASK_DEFINITION_UNVERIFIED');
 const xml=decodeTaskXmlBytes(raw.stdout);
 if(!/<Task\\b/i.test(xml)||!/<Actions(?:\\s[^>]*)?>/i.test(xml)||xml.length>131072)
  fail('QFR_PUBLIC_B_TASK_DEFINITION_UNVERIFIED');
 return crypto.createHash('sha256').update(raw.stdout).digest('hex');
}
function taskProbe(controlRoot){
 const script=path.join(controlRoot,PROBE_RELATIVE);
 lstatRegular(script,20,65536);
 const output=run(fixedBinary('cscript'),['//NoLogo',script],{timeout:45000});
 let p;try{p=JSON.parse(output);}catch{fail('QFR_PUBLIC_B_TASK_PROBE_INVALID');}
 if(p?.ok!==true||typeof p.enabled!=='boolean'||
  !Number.isSafeInteger(p.state)||![p.instances,p.relatedProcesses,p.unknownProcessLines]
   .every(n=>Number.isSafeInteger(n)&&n>=0))
  fail('QFR_PUBLIC_B_TASK_PROBE_INVALID');
 return p;
}
function assertNoLocks(){
 if(fs.existsSync(CYCLE_LOCK)||fs.existsSync(WRITER_LOCK))
  fail('QFR_PUBLIC_B_SHARED_PC_LOCK_PRESENT');
}
function assertCoreQuietNow(controlRoot){
 assertNoLocks();
 const probe=taskProbe(controlRoot);
 const lock=fs.existsSync(CYCLE_LOCK);
 assertInstantCoreIdle(probe,lock,coreMaintenanceWindowBlockCode);
 return probe;
}
async function awaitCoreQuiet(controlRoot){
 assertNoLocks();
 return await awaitNaturalCoreIdle({
  sample:()=>({probe:taskProbe(controlRoot),lock:fs.existsSync(CYCLE_LOCK)}),
  wait:ms=>new Promise(resolve=>setTimeout(resolve,ms)),
  clock:Date.now,
  isReady:coreReadyForMaintenance,
  blockCode:coreMaintenanceWindowBlockCode
 },{windowMs:MAX_CORE_IDLE_WAIT_MS});
}
function validateCandidate(root,request){
 const controlRoot=path.resolve(root,'qfr-control');
 const controlHead=run(fixedGit(),['-C',controlRoot,'rev-parse','HEAD'],{timeout:15000});
 if(controlHead!==process.env.GITHUB_SHA)fail('QFR_PUBLIC_B_CONTROL_SOURCE_SHA_MISMATCH');
 const controlOrigin=run(fixedGit(),['-C',controlRoot,'config','--get','remote.origin.url'],{timeout:15000});
 if(!/github\\.com[:/]ansqhd5774-Choi\\/zgmini-pc-control(?:\\.git)?$/i.test(controlOrigin))
  fail('QFR_PUBLIC_B_CONTROL_ORIGIN_MISMATCH');
 const candidate=path.resolve(root,'qfr-product');
 const expected=path.resolve(root,'qfr-product');
 if(candidate.toLowerCase()!==expected.toLowerCase()||
  fs.realpathSync.native(candidate).toLowerCase()!==candidate.toLowerCase())
  fail('QFR_PUBLIC_B_CANDIDATE_ROOT_INVALID');
 const git=run(fixedGit(),['-C',candidate,'rev-parse','HEAD'],{timeout:15000});
 if(git!==request.sourceSha)fail('QFR_PUBLIC_B_PRODUCT_SOURCE_SHA_MISMATCH');
 run(fixedGit(),['-C',candidate,'diff','--quiet','HEAD','--'],{timeout:15000});
 const fileHashes={};
 for(const [relative,expectedSha] of Object.entries(EXPECTED)){
  const file=path.join(candidate,...relative.split('/'));
  lstatRegular(file,100,8_000_000);
  const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if(actual!==expectedSha)fail('QFR_PUBLIC_B_QFR_SOURCE_FILE_SHA_MISMATCH');
  fileHashes[relative]=actual;
 }
 return {candidate,scriptRoot:path.join(candidate,'scripts','pc-writer'),fileHashes};
}
function readScriptReceipt(scriptRoot,stdout,expectedPrefix){
 if(typeof stdout!=='string'||Buffer.byteLength(stdout)>65536)
  fail('QFR_PUBLIC_B_SCRIPT_OUTPUT_INVALID');
 const matches=[...stdout.matchAll(/^TXT_CREATED=([A-Za-z0-9_.-]{1,180}\.txt)$/gm)];
 if(matches.length!==1)fail('QFR_PUBLIC_B_SCRIPT_RECEIPT_MISSING');
 const file=path.join(scriptRoot,matches[0][1]);
 const st=lstatRegular(file,1,65536);
 const content=fs.readFileSync(file,'utf8');
 const rows={};
 for(const line of content.split(/\r?\n/)){
  const n=line.indexOf('=');
  if(n<1)continue;
  const k=line.slice(0,n),v=line.slice(n+1);
  if(!/^[A-Z0-9_]{1,80}$/.test(k)||v.length>20000||Object.hasOwn(rows,k))
   fail('QFR_PUBLIC_B_RESULT_TXT_INVALID');
  rows[k]=v;
 }
 if(!content.startsWith(expectedPrefix))fail('QFR_PUBLIC_B_RESULT_TXT_IDENTITY_INVALID');
 return {file,bytes:st.size,rows};
}
function executeNode(script,args,env){
 const r=spawnSync(NODE,[script,...args],{
  encoding:'utf8',shell:false,windowsHide:true,timeout:210000,maxBuffer:131072,
  stdio:['ignore','pipe','pipe'],env:{...process.env,...env,
   ZGMINI_PC_HOME:DATA_ROOT,GIT_TERMINAL_PROMPT:'0'}
 });
 return {status:r.status,error:r.error?String(r.error.code??'SPAWN_ERROR'):null,
  stdout:String(r.stdout??''),stderr:String(r.stderr??'')};
}
function safeNumber(v){return /^\d+(?:\.\d+)?$/.test(v??'')?Number(v):null;}
function summarize({request,preflight,apply,preview,taskXmlSha256,quietSamples,runId}){
 const p=preflight?.rows,a=apply?.rows,r=preview?.rows;
 const common={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
  requestId:request.requestId,sourceSha:request.sourceSha,
  expectedSourceSha256:request.expectedSourceSha256,taskXmlSha256,
  quietSamples,d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,
  taskCadenceChanges:0,pageUiChanges:0,referenceCacheChanges:0};
 const preflightPass=p?.RESULT==='PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE'&&
  p.MODE==='READ_ONLY_PREFLIGHT'&&p.SOURCE_SHA256===request.expectedSourceSha256&&
  p.OBSERVED_THROUGH==='2026-Q3'&&p.SQLITE_COMMITTED==='NO';
 if(!preflightPass)return {...common,status:'BLOCKED',code:'QFR_R2_PREFLIGHT_FAILED',
  preflightCode:safeCode(p?.ERROR)?p.ERROR:null,sqliteCommitted:'NO'};
 const applyPass=a?.RESULT==='PASS_QFR_SQLITE_APPEND_READBACK'&&
  a.MODE==='MANUALLY_CONFIRMED_APPEND_ONLY'&&
  a.EXPECTED_SOURCE_SHA256===request.expectedSourceSha256&&
  a.SOURCE_SHA256===request.expectedSourceSha256&&
  a.OBSERVED_THROUGH==='2026-Q3'&&a.SQLITE_COMMITTED==='YES'&&
  a.RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE==='YES';
 if(!applyPass)return {...common,status:a?.SQLITE_COMMITTED==='YES'?'STATE_UNKNOWN':'BLOCKED',
  code:a?.SQLITE_COMMITTED==='YES'?'QFR_R2_COMMITTED_POSTCHECK_REQUIRED':'QFR_R2_APPEND_NOT_COMMITTED',
  applyCode:safeCode(a?.ERROR)?a.ERROR:null,sqliteCommitted:a?.SQLITE_COMMITTED??'UNKNOWN'};
 const readbackPass=r?.RESULT==='PASS_QFR_STORED_READONLY_PREVIEW'&&
  r.MODE==='PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY'&&r.SOURCE_HTTP_REQUESTS==='0'&&
  r.D1_WRITES==='0'&&r.SCORE_WRITES==='0'&&r.WEB_DEPLOYMENTS==='0'&&
  r.SOURCE_SHA256===request.expectedSourceSha256&&r.OBSERVED_THROUGH==='2026-Q3'&&
  Number(r.STORED_SNAPSHOTS_VERIFIED)>=2&&
  safeNumber(r.MANUFACTURING_AFTER_TAX_MARGIN_PCT)!==null&&
  safeNumber(r.PREVIOUS_QUARTER_MARGIN_PCT)!==null&&
  Math.abs(Number(r.MANUFACTURING_AFTER_TAX_MARGIN_PCT)-18.8920731063226)<1e-10&&
  Math.abs(Number(r.PREVIOUS_QUARTER_MARGIN_PCT)-15.296910905034235)<1e-10;
 if(!readbackPass)return {...common,status:'STATE_UNKNOWN',code:'QFR_R3_STORED_READBACK_FAILED',
  sqliteCommitted:'YES',r3Code:safeCode(r?.ERROR)?r.ERROR:null};
 const c=Number(a.CHUNKS_INSERTED),s=Number(a.SNAPSHOTS_INSERTED);
 if(![0,1].includes(c)||! [0,1].includes(s)||c!==s)
  return {...common,status:'STATE_UNKNOWN',code:'QFR_R2_INSERT_COUNT_INVALID',
   sqliteCommitted:'YES'};
 return {...common,status:'PASS',
  code:c===0?'QFR_R2_ALREADY_STORED_R3_VERIFIED':'QFR_R2_APPENDED_R3_VERIFIED',
  sqliteCommitted:'YES',priorSnapshots:safeNumber(p.PRIOR_CENSUS_SNAPSHOTS),
  priorChunks:safeNumber(p.PRIOR_CENSUS_CHUNKS),chunksInserted:c,snapshotsInserted:s,
  observedThrough:'2026-Q3',sourceSha256:request.expectedSourceSha256,
  sourceDataUpdatedOn:a.SOURCE_DATA_UPDATED_ON??null,
  q3MarginPct:18.8920731063226,q2RevisedMarginPct:15.296910905034235,
  changePercentagePoints:3.595162201288364,
  storedSnapshotsVerified:Number(r.STORED_SNAPSHOTS_VERIFIED),
  snapshotSha256:r.SNAPSHOT_SHA256,sourceRetrievedAt:r.SOURCE_RETRIEVED_AT,
  sourceStoredAt:safeNumber(r.SOURCE_STORED_AT)};
}

function writeResult(file,value){
 const bytes=Buffer.from(JSON.stringify(value));
 const fd=fs.openSync(file,'wx',0o600);
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function resultPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(typeof temp!=='string'||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))
  fail('QFR_PUBLIC_B_RUN_RESULT_PATH_INVALID');
 return path.join(temp,'qfr-public-r2-'+run+'.json');
}
function githubHeaders(token){
 return {accept:'application/vnd.github+json',authorization:'Bearer '+token,
  'x-github-api-version':'2022-11-28','content-type':'application/json'};
}
async function postResult(issueNumber,body,token,runId){
 const api='https://api.github.com/repos/'+CONTROL+'/issues/'+issueNumber+'/comments';
 const marker='<!-- qfr-public-r2:'+issueNumber+':'+runId+' -->';
 const headers=githubHeaders(token);
 const get=await fetch(api+'?per_page=100',{method:'GET',redirect:'error',headers,
  signal:AbortSignal.timeout(20000)});
 if(!get.ok)fail('QFR_PUBLIC_B_COMMENT_LIST_FAILED');
 const items=await get.json();
 if(!Array.isArray(items)||items.length>=100)fail('QFR_PUBLIC_B_COMMENT_LIST_INCOMPLETE');
 if(items.some(x=>typeof x.body==='string'&&x.body.includes(marker)))
  return {state:'ALREADY_REPORTED'};
 const res=await fetch(api,{method:'POST',redirect:'error',headers,
  body:JSON.stringify({body:marker+'\n'+body}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)fail('QFR_PUBLIC_B_COMMENT_POST_FAILED');
 const created=await res.json();
 if(!Number.isSafeInteger(created?.id)||!String(created.body??'').includes(marker))
  fail('QFR_PUBLIC_B_COMMENT_READBACK_FAILED');
 return {state:'REPORTED',commentId:created.id};
}
function formatReport(v,runUrl){
 return [
  '## QFR R2 SQLite 단회 저장 및 R3 검증',
  '',
  '- 결과: **'+v.status+' / '+v.code+'**',
  '- Source: `'+v.sourceSha+'`',
  '- ZIP SHA-256: `'+v.expectedSourceSha256+'`',
  '- 관측 분기: '+(v.observedThrough??'미확인'),
  '- SQLite commit: '+(v.sqliteCommitted??'UNKNOWN'),
  '- 신규 chunk/snapshot: '+(v.chunksInserted??'미확인')+'/'+(v.snapshotsInserted??'미확인'),
  '- 저장본 검증 snapshot 수: '+(v.storedSnapshotsVerified??'미확인'),
  '- Q3 세후이익률: '+(v.q3MarginPct??'미확인')+'%',
  '- 개정 Q2 세후이익률: '+(v.q2RevisedMarginPct??'미확인')+'%',
  '- D1 쓰기: 0',
  '- 점수/Reference Cache/UI/Task cadence 변경: 0',
  '- 실행: '+runUrl
 ].join('\n');
}

function appendJournal(file,phase,details={}){
 const row={at:new Date().toISOString(),phase,...details};
 const bytes=Buffer.from(JSON.stringify(row)+'\\r\\n');
 const fd=fs.openSync(file,'a');
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function validR3(rows,request){
 return rows?.RESULT==='PASS_QFR_STORED_READONLY_PREVIEW'&&
  rows.MODE==='PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY'&&
  rows.SOURCE_HTTP_REQUESTS==='0'&&rows.D1_WRITES==='0'&&
  rows.SCORE_WRITES==='0'&&rows.WEB_DEPLOYMENTS==='0'&&
  rows.SOURCE_SHA256===request.expectedSourceSha256&&
  rows.OBSERVED_THROUGH==='2026-Q3'&&
  Number(rows.STORED_SNAPSHOTS_VERIFIED)>=2&&
  safeNumber(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT)!==null&&
  safeNumber(rows.PREVIOUS_QUARTER_MARGIN_PCT)!==null&&
  Math.abs(Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT)-18.8920731063226)<1e-10&&
  Math.abs(Number(rows.PREVIOUS_QUARTER_MARGIN_PCT)-15.296910905034235)<1e-10;
}
function verifiedReadback(rows){
 return {
  observedThrough:rows.OBSERVED_THROUGH,sourceSha256:rows.SOURCE_SHA256,
  sourceRetrievedAt:rows.SOURCE_RETRIEVED_AT??null,
  sourceStoredAt:safeNumber(rows.SOURCE_STORED_AT),
  snapshotSha256:rows.SNAPSHOT_SHA256??null,
  marginPct:safeNumber(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),
  previousQuarterMarginPct:safeNumber(rows.PREVIOUS_QUARTER_MARGIN_PCT),
  changePercentagePoints:safeNumber(rows.CHANGE_PERCENTAGE_POINTS),
  storedSnapshotsVerified:Number(rows.STORED_SNAPSHOTS_VERIFIED)
 };
}
export async function runQfrPublicR2Once({eventPath=process.env.GITHUB_EVENT_PATH,
 workspace=process.env.GITHUB_WORKSPACE,env=process.env}={}){
 let request=null,output=null,result=null,runId=env.GITHUB_RUN_ID;
 let lock=null,journal=null,retainLock=false,claimConsumed=false,applyStarted=false;
 try{
  if(!eventPath||!workspace||env.GITHUB_REPOSITORY!==CONTROL||
   env.GITHUB_EVENT_NAME!=='issues'||env.GITHUB_EVENT_ACTION!=='opened'||
   env.GITHUB_REF!=='refs/heads/main'||
   env.GITHUB_WORKFLOW_REF!==CONTROL+'/.github/workflows/pc-qfr-r2-public-append-once.yml@refs/heads/main'||
   env.GITHUB_RUN_ATTEMPT!=='1')
   fail('QFR_PUBLIC_B_WORKFLOW_CONTEXT_INVALID');
  const event=JSON.parse(fs.readFileSync(eventPath,'utf8'));
  request=validateQfrPublicRequest(event);
  const token=env.GITHUB_TOKEN;
  if(typeof token!=='string'||token.length<20)fail('QFR_PUBLIC_B_GITHUB_TOKEN_MISSING');
  if(!/^[0-9]{1,20}$/.test(runId??''))fail('QFR_PUBLIC_B_RUN_ID_INVALID');
  output=resultPath();
  const {candidate,scriptRoot}=validateCandidate(workspace,request);
  const controlRoot=path.resolve(workspace,'qfr-control');
  checkPathScope();
  if(!fs.existsSync(NODE))fail('QFR_PUBLIC_B_NODE_RUNTIME_MISSING');
  const taskXmlSha256=readTaskXml();
  assertNoLocks();
  const quiet=await awaitCoreQuiet(controlRoot);
  assertCoreQuietNow(controlRoot);
  if(readTaskXml()!==taskXmlSha256)fail('QFR_PUBLIC_B_TASK_DEFINITION_DRIFT_BEFORE_CLAIM');

  // Use the same OS-level mutex and exact-request journal as all existing Writer B jobs.
  // No PC database operation begins before both the Core idle proof and this mutex.
  lock=acquireInstallLock({journalRoot:JOURNAL_ROOT,requestId:request.requestId,
   sharedLock:WRITER_LOCK});
  assertCoreQuietNow(controlRoot);
  if(readTaskXml()!==taskXmlSha256)fail('QFR_PUBLIC_B_TASK_DEFINITION_DRIFT_AFTER_LOCK');

  const childEnv={ZGMINI_PC_HOME:DATA_ROOT};
  const r2=path.join(scriptRoot,'EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs');
  const r3=path.join(scriptRoot,'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs');

  // First run is the existing R2 default read-only preflight.
  const preExec=executeNode(r2,[],childEnv);
  const preflight=readScriptReceipt(scriptRoot,preExec.stdout,'EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND');
  const p=preflight.rows;
  if(p.RESULT!=='PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE'||
   p.MODE!=='READ_ONLY_PREFLIGHT'||p.SOURCE_SHA256!==request.expectedSourceSha256||
   p.OBSERVED_THROUGH!=='2026-Q3'||p.SQLITE_COMMITTED!=='NO'){
   result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,status:'BLOCKED',code:'QFR_R2_PREFLIGHT_FAILED',
    preflightCode:safeCode(p.ERROR)?p.ERROR:null,sqliteCommitted:'NO',
    sourceSha256:p.SOURCE_SHA256??null,observedThrough:p.OBSERVED_THROUGH??null,
    d1Writes:0,scoreWrites:0,pageUiChanges:0,taskCadenceChanges:0};
  }else{
   // If a previous exact source was already appended, recognize it with R3 and
   // do not consume a second one-shot claim or issue another SQLite write.
   const beforeExec=executeNode(r3,[],childEnv);
   const beforeReceipt=readScriptReceipt(scriptRoot,beforeExec.stdout,
    'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY');
   if(validR3(beforeReceipt.rows,request)){
    result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
     requestId:request.requestId,status:'PASS',code:'QFR_R2_ALREADY_STORED_R3_VERIFIED',
     sqliteCommitted:'YES',priorSnapshots:safeNumber(p.PRIOR_CENSUS_SNAPSHOTS),
     priorChunks:safeNumber(p.PRIOR_CENSUS_CHUNKS),chunksInserted:0,snapshotsInserted:0,
     observedThrough:'2026-Q3',sourceSha256:request.expectedSourceSha256,
     sourceDataUpdatedOn:p.SOURCE_DATA_UPDATED_ON??null,
     q3MarginPct:18.8920731063226,q2RevisedMarginPct:15.296910905034235,
     changePercentagePoints:3.595162201288364,
     storedSnapshotsVerified:Number(beforeReceipt.rows.STORED_SNAPSHOTS_VERIFIED),
     readback:verifiedReadback(beforeReceipt.rows),d1Writes:0,scoreWrites:0,
     taskDefinitionChanges:0,taskCadenceChanges:0,pageUiChanges:0};
   }else{
    // Claim the exact QFR source effect once, then journal it before any DB commit.
    claimScopedWriterEffect({journalRoot:JOURNAL_ROOT,requestId:request.requestId,
     sharedLock:WRITER_LOCK,fd:lock.fd,effectSha256:EFFECT_SHA});
    claimConsumed=true;
    journal=createInstallJournal({journalRoot:JOURNAL_ROOT,requestId:request.requestId,
     sharedLock:WRITER_LOCK,fd:lock.fd});
    appendJournal(journal.journalFile,'QFR_R2_APPLY_INTENT',{
     sourceSha256:request.expectedSourceSha256,observedThrough:'2026-Q3',
     effectSha256:EFFECT_SHA});
    assertCoreQuietNow(controlRoot);
    if(readTaskXml()!==taskXmlSha256)fail('QFR_PUBLIC_B_TASK_DEFINITION_DRIFT_BEFORE_APPLY');

    // Existing R2 itself repeats the Census GET, validates the exact SHA pin,
    // begins one SQLite transaction, inserts append-only rows and reads them back.
    applyStarted=true;
    const applyExec=executeNode(r2,['--apply','--confirm-census-qfr-sqlite-append',
     '--expected-source-sha256',request.expectedSourceSha256],childEnv);
    let applyReceipt=null;
    try{
     applyReceipt=readScriptReceipt(scriptRoot,applyExec.stdout,
      'EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND');
    }catch{
     // A missing apply receipt is not permission to retry. One R3 read-only
     // inspection may reconcile whether the exact source is present.
     const recoveryExec=executeNode(r3,[],childEnv);
     const recovery=readScriptReceipt(scriptRoot,recoveryExec.stdout,
      'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY');
     if(validR3(recovery.rows,request)){
      appendJournal(journal.journalFile,'QFR_R2_COMMIT_CONFIRMED_BY_R3',{
       sourceSha256:request.expectedSourceSha256,
       snapshotSha256:recovery.rows.SNAPSHOT_SHA256??null});
      appendJournal(journal.journalFile,'FINALIZED',{status:'R3_READBACK_VERIFIED'});
      result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
       requestId:request.requestId,status:'PASS',
       code:'QFR_R2_RESULT_LOST_R3_CONFIRMED_STORED',sqliteCommitted:'YES',
       observedThrough:'2026-Q3',sourceSha256:request.expectedSourceSha256,
       chunksInserted:null,snapshotsInserted:null,
       readback:verifiedReadback(recovery.rows),storedSnapshotsVerified:
        Number(recovery.rows.STORED_SNAPSHOTS_VERIFIED),
       d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,
       taskCadenceChanges:0,pageUiChanges:0};
     }else{
      retainLock=true;
      appendJournal(journal.journalFile,'RECOVERY_REQUIRED',{
       code:'QFR_R2_APPLY_RECEIPT_MISSING',
       recoveryObservedThrough:recovery.rows.OBSERVED_THROUGH??null,
       recoverySourceSha256:recovery.rows.SOURCE_SHA256??null});
      result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
       requestId:request.requestId,status:'STATE_UNKNOWN',
       code:'QFR_R2_APPLY_RECEIPT_MISSING',sqliteCommitted:'UNKNOWN',
       r3ObservedThrough:recovery.rows.OBSERVED_THROUGH??null,
       r3SourceSha256:recovery.rows.SOURCE_SHA256??null,d1Writes:0,
       scoreWrites:0,taskDefinitionChanges:0,taskCadenceChanges:0,pageUiChanges:0};
     }
    }
    if(!result){
     const a=applyReceipt.rows;
     const committed=a.SQLITE_COMMITTED==='YES';
     if(a.RESULT==='PASS_QFR_SQLITE_APPEND_READBACK'&&
      a.MODE==='MANUALLY_CONFIRMED_APPEND_ONLY'&&
      a.EXPECTED_SOURCE_SHA256===request.expectedSourceSha256&&
      a.SOURCE_SHA256===request.expectedSourceSha256&&a.OBSERVED_THROUGH==='2026-Q3'&&
      committed&&a.RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE==='YES'){
      appendJournal(journal.journalFile,'QFR_R2_COMMITTED',{
       chunksInserted:safeNumber(a.CHUNKS_INSERTED),
       snapshotsInserted:safeNumber(a.SNAPSHOTS_INSERTED)});
      const previewExec=executeNode(r3,[],childEnv);
      const preview=readScriptReceipt(scriptRoot,previewExec.stdout,
       'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY');
      if(validR3(preview.rows,request)&&readTaskXml()===taskXmlSha256){
       appendJournal(journal.journalFile,'R3_STORED_READBACK_VERIFIED',{
        sourceSha256:preview.rows.SOURCE_SHA256,
        snapshotSha256:preview.rows.SNAPSHOT_SHA256??null});
       appendJournal(journal.journalFile,'FINALIZED',{status:'PASS'});
       result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
        requestId:request.requestId,status:'PASS',
        code:Number(a.CHUNKS_INSERTED)===0?'QFR_R2_ALREADY_STORED_R3_VERIFIED':
         'QFR_R2_APPENDED_R3_VERIFIED',sqliteCommitted:'YES',
        priorSnapshots:safeNumber(p.PRIOR_CENSUS_SNAPSHOTS),
        priorChunks:safeNumber(p.PRIOR_CENSUS_CHUNKS),
        chunksInserted:safeNumber(a.CHUNKS_INSERTED),
        snapshotsInserted:safeNumber(a.SNAPSHOTS_INSERTED),
        observedThrough:'2026-Q3',sourceSha256:request.expectedSourceSha256,
        q3MarginPct:18.8920731063226,q2RevisedMarginPct:15.296910905034235,
        changePercentagePoints:3.595162201288364,
        storedSnapshotsVerified:Number(preview.rows.STORED_SNAPSHOTS_VERIFIED),
        readback:verifiedReadback(preview.rows),d1Writes:0,scoreWrites:0,
        taskDefinitionChanges:0,taskCadenceChanges:0,pageUiChanges:0};
      }else{
       retainLock=true;
       appendJournal(journal.journalFile,'RECOVERY_REQUIRED',{
        code:'QFR_R3_STORED_READBACK_FAILED',
        sourceSha256:preview.rows.SOURCE_SHA256??null,
        observedThrough:preview.rows.OBSERVED_THROUGH??null});
       result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
        requestId:request.requestId,status:'STATE_UNKNOWN',
        code:'QFR_R3_STORED_READBACK_FAILED',sqliteCommitted:'YES',
        d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,
        taskCadenceChanges:0,pageUiChanges:0};
      }
     }else if(!committed&&a.SQLITE_COMMITTED==='NO'){
      appendJournal(journal.journalFile,'STOPPED_NO_COMMIT',{
       code:safeCode(a.ERROR)?a.ERROR:'QFR_R2_APPEND_NOT_COMMITTED'});
      appendJournal(journal.journalFile,'FINALIZED',{status:'BLOCKED_NO_COMMIT'});
      result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
       requestId:request.requestId,status:'BLOCKED',
       code:safeCode(a.ERROR)?a.ERROR:'QFR_R2_APPEND_NOT_COMMITTED',
       sqliteCommitted:'NO',d1Writes:0,scoreWrites:0,
       taskDefinitionChanges:0,taskCadenceChanges:0,pageUiChanges:0};
     }else{
      retainLock=true;
      appendJournal(journal.journalFile,'RECOVERY_REQUIRED',{
       code:'QFR_R2_COMMIT_STATE_UNKNOWN',
       sqliteCommitted:a.SQLITE_COMMITTED??'UNKNOWN'});
      result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request.issueNumber,
       requestId:request.requestId,status:'STATE_UNKNOWN',
       code:'QFR_R2_COMMIT_STATE_UNKNOWN',
       sqliteCommitted:a.SQLITE_COMMITTED??'UNKNOWN',
       d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,
       taskCadenceChanges:0,pageUiChanges:0};
     }
    }
   }
  }
 }catch(error){
  if(claimConsumed)retainLock=true;
  result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request?.issueNumber??null,
   requestId:request?.requestId??null,status:applyStarted?'STATE_UNKNOWN':'BLOCKED',
   code:applyStarted?'QFR_PUBLIC_B_APPLY_OUTCOME_UNCERTAIN':
    (safeCode(error?.code)?error.code:'QFR_PUBLIC_B_EXECUTOR_BLOCKED'),
   sqliteCommitted:applyStarted?'UNKNOWN':'NOT_STARTED',d1Writes:0,scoreWrites:0,
   pageUiChanges:0,taskDefinitionChanges:0,taskCadenceChanges:0};
  if(journal&&retainLock){
   try{appendJournal(journal.journalFile,'RECOVERY_REQUIRED',{code:result.code});}catch{}
  }
 }finally{
  if(lock){
   try{releaseInstallClaim({fd:lock.fd,sharedLock:WRITER_LOCK,
    requestId:request.requestId,retain:retainLock});}
   catch{
    retainLock=true;
    result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',issueNumber:request?.issueNumber??null,
     requestId:request?.requestId??null,status:'STATE_UNKNOWN',
     code:'QFR_PUBLIC_B_SHARED_LOCK_FINALIZE_FAILED',
     sqliteCommitted:applyStarted?'UNKNOWN':'NOT_STARTED',
     d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,taskCadenceChanges:0,pageUiChanges:0};
   }
  }
 }
 if(!result)result={schema:'ZGMINI_QFR_PUBLIC_APPEND_RESULT_V1',
  issueNumber:request?.issueNumber??null,requestId:request?.requestId??null,
  status:'STATE_UNKNOWN',code:'QFR_PUBLIC_B_RESULT_NOT_CREATED',
  sqliteCommitted:'UNKNOWN',d1Writes:0,scoreWrites:0,taskDefinitionChanges:0,
  taskCadenceChanges:0,pageUiChanges:0};
 try{output??=resultPath();if(!fs.existsSync(output))writeResult(output,result);}catch{}
 if(request&&result){
  try{await postResult(request.issueNumber,
   formatReport(result,'https://github.com/'+CONTROL+'/actions/runs/'+runId),
   env.GITHUB_TOKEN,runId);}
  catch{}
 }
 return result;
}

if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 runQfrPublicR2Once().then(r=>{
  console.log(JSON.stringify({status:r.status,code:r.code,issueNumber:r.issueNumber,
   observedThrough:r.observedThrough??null,sqliteCommitted:r.sqliteCommitted??null,
   d1Writes:r.d1Writes??0}));
  if(r.status!=='PASS')process.exitCode=2;
 }).catch(error=>{
  console.error(safeCode(error?.code)?error.code:'QFR_PUBLIC_B_FATAL');
  process.exitCode=1;
 });
}
