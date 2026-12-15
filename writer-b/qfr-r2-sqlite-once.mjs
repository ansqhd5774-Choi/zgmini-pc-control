import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const OWNER='ansqhd5774-Choi';
const PRODUCT_SHA='05f71e125904e10d9e35663d56f108c1ff98f83b';
const SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const TITLE='qfr-r2-sqlite-append-once';
const LABEL='pc-writer-b-install';
const ROOT='E:/ZGmini/data/pc-writer';
const REQUIRED=[
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R1_READONLY.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs'
];
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);
const fail=code=>{throw Object.assign(new Error(code),{code});};
function exact(x,keys){
 return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&
  keys.every(k=>Object.hasOwn(x,k));
}
export function validateQfrR2Issue(event){
 const issue=event?.issue,repo=event?.repository;
 if(event?.action!=='opened'||repo?.full_name!==CONTROL||repo?.private!==true||
  event?.sender?.login!==OWNER||issue?.user?.login!==OWNER||issue?.title!==TITLE||
  issue?.state!=='open'||!Number.isSafeInteger(issue?.number)||issue.number<1||
  !issue.labels?.some(x=>x?.name===LABEL))fail('QFR_R2_ISSUE_IDENTITY_INVALID');
 let body;try{body=JSON.parse(issue.body);}catch{fail('QFR_R2_REQUEST_JSON_INVALID');}
 const keys=['schema','requestId','sourceRepository','sourceSha','expectedSourceSha256'];
 if(!exact(body,keys)||body.schema!=='ZGMINI_QFR_R2_APPEND_ONCE_V1'||
  !/^qfr-r2-[a-z0-9-]{8,60}$/.test(body.requestId??'')||
  body.sourceRepository!==PRODUCT||body.sourceSha!==PRODUCT_SHA||
  body.expectedSourceSha256!==SOURCE_SHA)fail('QFR_R2_REQUEST_PIN_INVALID');
 return Object.freeze({issueNumber:issue.number,requestId:body.requestId,
  sourceRepository:body.sourceRepository,sourceSha:body.sourceSha,
  expectedSourceSha256:body.expectedSourceSha256});
}
function safeOutputPath(){
 const runId=process.env.GITHUB_RUN_ID;
 if(!/^[0-9]{1,20}$/.test(runId??''))fail('QFR_R2_RUN_ID_INVALID');
 const temp=process.env.RUNNER_TEMP;
 if(typeof temp!=='string'||!path.isAbsolute(temp))fail('QFR_R2_TEMP_ROOT_INVALID');
 return path.join(temp,'qfr-r2-'+process.env.GITHUB_RUN_ID+'.json');
}
function git(exe,cwd,args){
 return execFileSync(exe,args,{cwd,encoding:'utf8',timeout:15000,
  windowsHide:true,maxBuffer:32768,stdio:['ignore','pipe','ignore'],
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}).trim();
}
function parseLog(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>32768)fail('QFR_R2_LOG_INVALID');
 const out={};
 for(const line of text.split(/\r?\n/)){
  const i=line.indexOf('=');
  if(i<1)continue;
  const k=line.slice(0,i),v=line.slice(i+1);
  if(!/^[A-Z0-9_]{1,64}$/.test(k)||v.length>512||Object.hasOwn(out,k))fail('QFR_R2_LOG_INVALID');
  out[k]=v;
 }
 return out;
}
function runScript(node,scriptDir,script,args=[]){
 let stdout='',exitCode=0,errorCode=null;
 try{
  stdout=execFileSync(node,[path.join(scriptDir,script),...args],{
   cwd:scriptDir,encoding:'utf8',timeout:180000,windowsHide:true,maxBuffer:65536,
   env:{...process.env,ZGMINI_PC_HOME:ROOT,GIT_TERMINAL_PROMPT:'0'},
   stdio:['ignore','pipe','pipe']});
 }catch(error){
  stdout=String(error?.stdout??'');
  exitCode=Number.isInteger(error?.status)?error.status:1;
  errorCode=safeCode(error?.code)?error.code:null;
 }
 const match=stdout.match(/(?:^|\r?\n)TXT_CREATED=([A-Za-z0-9_.-]{1,160}\.txt)(?:\r?\n|$)/);
 if(!match) return {exitCode,errorCode,rows:null,stdoutSeen:Boolean(stdout)};
 const file=path.join(scriptDir,match[1]);
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>32768)
  fail('QFR_R2_RESULT_FILE_UNTRUSTED');
 return {exitCode,errorCode,rows:parseLog(fs.readFileSync(file,'utf8')),stdoutSeen:true};
}
function writeResult(file,value){
 const bytes=Buffer.from(JSON.stringify(value));
 const fd=fs.openSync(file,'wx',0o600);
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function validateCandidate(candidateRoot,request,workspace){
 const root=fs.realpathSync(candidateRoot);
 const expected=path.resolve(workspace,'qfr-r2-candidate');
 if(root.toLowerCase()!==expected.toLowerCase())fail('QFR_R2_CANDIDATE_ROOT_MISMATCH');
 const gitExe=process.env.GIT_EXE??'git';
 if(git(gitExe,root,['rev-parse','HEAD'])!==request.sourceSha)fail('QFR_R2_CANDIDATE_SHA_MISMATCH');
 for(const relative of REQUIRED){
  git(gitExe,root,['ls-files','--error-unmatch','--',relative]);
  git(gitExe,root,['diff','--quiet','HEAD','--',relative]);
  const file=path.join(root,...relative.split('/')),st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)fail('QFR_R2_SOURCE_FILE_UNTRUSTED');
 }
 return path.join(root,'scripts','pc-writer');
}
function previewRows(rows,expectedSha){
 if(!rows||rows.RESULT!=='PASS_QFR_STORED_READONLY_PREVIEW'||
  rows.MODE!=='PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY'||
  rows.SOURCE_HTTP_REQUESTS!=='0'||rows.D1_WRITES!=='0'||
  rows.SCORE_WRITES!=='0'||rows.WEB_DEPLOYMENTS!=='0'||
  rows.SOURCE_SHA256!==expectedSha||rows.OBSERVED_THROUGH!=='2026-Q3'||
  !/^\d+(?:\.\d+)?$/.test(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT??'')||
  !/^\d+(?:\.\d+)?$/.test(rows.PREVIOUS_QUARTER_MARGIN_PCT??'')||
  !/^\d+$/.test(rows.STORED_SNAPSHOTS_VERIFIED??'')||
  Number(rows.STORED_SNAPSHOTS_VERIFIED)<2)fail('QFR_R2_POST_APPEND_R3_READBACK_INVALID');
 return {
  observedThrough:rows.OBSERVED_THROUGH,
  sourceSha256:rows.SOURCE_SHA256,
  sourceRetrievedAt:rows.SOURCE_RETRIEVED_AT,
  sourceStoredAt:Number(rows.SOURCE_STORED_AT),
  snapshotSha256:rows.SNAPSHOT_SHA256,
  marginPct:Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),
  previousQuarterMarginPct:Number(rows.PREVIOUS_QUARTER_MARGIN_PCT),
  changePercentagePoints:Number(rows.CHANGE_PERCENTAGE_POINTS),
  storedSnapshotsVerified:Number(rows.STORED_SNAPSHOTS_VERIFIED)
 };
}
export function summarizeQfrR2Outcome({preflight,apply,preview,expectedSha256}){
 const p=preflight?.rows,a=apply?.rows;
 const base={expectedSourceSha256:expectedSha256,
  providerCalls:null,sqliteWrites:null,d1Queries:0,d1Writes:0,scoreWrites:0,
  taskChanges:0,pageChanges:0};
 if(!p||p.RESULT!=='PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE'||
  p.MODE!=='READ_ONLY_PREFLIGHT'||p.SOURCE_SHA256!==expectedSha256||
  p.OBSERVED_THROUGH!=='2026-Q3'||p.SQLITE_COMMITTED!=='NO')
  return {...base,status:'BLOCKED',code:'QFR_R2_PREFLIGHT_FAILED',
   preflightCode:safeCode(p?.ERROR)?p.ERROR:null,sqliteCommitted:'NO'};
 if(!a||a.RESULT!=='PASS_QFR_SQLITE_APPEND_READBACK'||
  a.MODE!=='MANUALLY_CONFIRMED_APPEND_ONLY'||
  a.EXPECTED_SOURCE_SHA256!==expectedSha256||a.SOURCE_SHA256!==expectedSha256||
  a.OBSERVED_THROUGH!=='2026-Q3'||a.SQLITE_COMMITTED!=='YES'||
  a.RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE!=='YES'||
  !/^[01]$/.test(a.CHUNKS_INSERTED??'')||!/^[01]$/.test(a.SNAPSHOTS_INSERTED??''))
  return {...base,status:'STATE_UNKNOWN',code:'QFR_R2_APPLY_OUTCOME_NOT_VERIFIED',
   applyCode:safeCode(a?.ERROR)?a.ERROR:null,sqliteCommitted:a?.SQLITE_COMMITTED??'UNKNOWN'};
 const readback=previewRows(preview?.rows,expectedSha256);
 return {...base,status:'PASS',code:Number(a.CHUNKS_INSERTED)===0&&Number(a.SNAPSHOTS_INSERTED)===0?
   'QFR_R2_ALREADY_STORED_AND_R3_VERIFIED':'QFR_R2_APPENDED_AND_R3_VERIFIED',
  priorSnapshots:Number(p.PRIOR_CENSUS_SNAPSHOTS),priorChunks:Number(p.PRIOR_CENSUS_CHUNKS),
  chunksInserted:Number(a.CHUNKS_INSERTED),snapshotsInserted:Number(a.SNAPSHOTS_INSERTED),
  sourceSha256:expectedSha256,observedThrough:'2026-Q3',
  r2SourceDataUpdatedOn:a.SOURCE_DATA_UPDATED_ON??null,readback,
  sqliteCommitted:'YES',rawZipArchived:'YES',providerCalls:2,sqliteWrites:Number(a.CHUNKS_INSERTED)+Number(a.SNAPSHOTS_INSERTED),
  d1Queries:0,d1Writes:0,scoreWrites:0,taskChanges:0,pageChanges:0};
}
export async function runQfrR2Once({eventFile=process.env.GITHUB_EVENT_PATH,
 workspace=process.env.GITHUB_WORKSPACE,node=process.env.QFR_NODE??'E:/ZGmini/runtime/node.exe'}={}){
 let request,resultPath;
 try{
  if(!eventFile||!workspace)fail('QFR_R2_EVENT_CONTEXT_MISSING');
  const event=JSON.parse(fs.readFileSync(eventFile,'utf8'));
  request=validateQfrR2Issue(event);
  resultPath=safeOutputPath();
  if(fs.existsSync(resultPath))fail('QFR_R2_EXISTING_RUN_RESULT');
  const candidate=validateCandidate(path.join(workspace,'qfr-r2-candidate'),request,workspace);
  const r2='EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs';
  const r3='EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs';
  const preflight=runScript(node,candidate,r2,[]);
  const p=preflight.rows;
  if(!p||p.RESULT!=='PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE'||
    p.MODE!=='READ_ONLY_PREFLIGHT'||p.SOURCE_SHA256!==request.expectedSourceSha256||
    p.OBSERVED_THROUGH!=='2026-Q3'||p.SQLITE_COMMITTED!=='NO'){
   const result={schema:'ZGMINI_QFR_R2_B_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,status:'BLOCKED',code:'QFR_R2_PREFLIGHT_FAILED',
    preflightCode:safeCode(p?.ERROR)?p.ERROR:null,expectedSourceSha256:request.expectedSourceSha256,
    d1Writes:0,scoreWrites:0,taskChanges:0,pageChanges:0,sqliteCommitted:'NO'};
   writeResult(resultPath,result);return result;
  }
  const apply=runScript(node,candidate,r2,['--apply','--confirm-census-qfr-sqlite-append',
   '--expected-source-sha256',request.expectedSourceSha256]);
  const a=apply.rows;
  if(!a||a.RESULT!=='PASS_QFR_SQLITE_APPEND_READBACK'||a.SQLITE_COMMITTED!=='YES'){
   const r3attempt=runScript(node,candidate,r3,[]);
   const value={schema:'ZGMINI_QFR_R2_B_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,status:'STATE_UNKNOWN',code:'QFR_R2_APPLY_RESULT_UNCERTAIN',
    applyCode:safeCode(a?.ERROR)?a.ERROR:null,sqliteCommitted:a?.SQLITE_COMMITTED??'UNKNOWN',
    sourceSha256:request.expectedSourceSha256,
    r3Status:r3attempt.rows?.RESULT??'UNAVAILABLE',d1Writes:0,scoreWrites:0,
    taskChanges:0,pageChanges:0};
   writeResult(resultPath,value);return value;
  }
  const preview=runScript(node,candidate,r3,[]);
  let result;
  try{
   result={schema:'ZGMINI_QFR_R2_B_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,...summarizeQfrR2Outcome({preflight,apply,preview,
     expectedSha256:request.expectedSourceSha256})};
  }catch(error){
   result={schema:'ZGMINI_QFR_R2_B_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,status:'STATE_UNKNOWN',
    code:safeCode(error?.code)?error.code:'QFR_R2_RESULT_VALIDATION_FAILED',
    sqliteCommitted:'YES',d1Writes:0,scoreWrites:0,taskChanges:0,pageChanges:0};
  }
  writeResult(resultPath,result);return result;
 }catch(error){
  const value={schema:'ZGMINI_QFR_R2_B_RESULT_V1',issueNumber:request?.issueNumber??null,
   requestId:request?.requestId??null,status:'BLOCKED',
   code:safeCode(error?.code)?error.code:'QFR_R2_B_EXECUTOR_BLOCKED',
   sqliteCommitted:'NOT_STARTED',d1Writes:0,scoreWrites:0,taskChanges:0,pageChanges:0};
  try{resultPath??=safeOutputPath();if(!fs.existsSync(resultPath))writeResult(resultPath,value);}catch{}
  return value;
 }
}
export function writeQfrR2CheckoutOutput(eventFile=process.env.GITHUB_EVENT_PATH,
 output=process.env.GITHUB_OUTPUT){
 if(!eventFile||!output)fail('QFR_R2_REQUEST_OUTPUT_CONTEXT_MISSING');
 const request=validateQfrR2Issue(JSON.parse(fs.readFileSync(eventFile,'utf8')));
 fs.appendFileSync(output,'sourceSha='+request.sourceSha+'\\nexpectedSourceSha256='+request.expectedSourceSha256+'\\n',
  {encoding:'utf8',flag:'a'});
 return {sourceSha:request.sourceSha,expectedSourceSha256:request.expectedSourceSha256};
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 if(process.argv[2]==='--validate-request'){
  const value=writeQfrR2CheckoutOutput();
  console.log(JSON.stringify({status:'REQUEST_VERIFIED',sourceSha:value.sourceSha}));
 }else{
  const result=await runQfrR2Once();
  console.log(JSON.stringify({status:result.status,code:result.code,issueNumber:result.issueNumber,
   sourceSha256:result.sourceSha256??result.expectedSourceSha256??null,
   observedThrough:result.observedThrough??null,sqliteCommitted:result.sqliteCommitted??null,
   d1Writes:result.d1Writes??0,scoreWrites:result.scoreWrites??0}));
  if(!['PASS','BLOCKED'].includes(result.status))process.exitCode=1;
 }
}
