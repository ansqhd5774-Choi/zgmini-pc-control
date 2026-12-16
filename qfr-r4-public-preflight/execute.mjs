import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const OWNER='ansqhd5774-Choi';
const REPOSITORY_ID=1442936296;
const OWNER_ID=327938088;
const WORKFLOW='.github/workflows/qfr-r4-public-preflight-once.yml';
const TITLE='qfr-r4-public-d1-preflight-once';
const LABEL='pc-writer-b-install';
const PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const NODE='E:/ZGmini/runtime/node.exe';
const DB_ROOT='E:/ZGmini/data/pc-writer';
const EXPECTED_ZIP_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const EXPECTED_SNAPSHOT_SHA='310d555fbd43277cabcba993f69eacfe95829ff2ae30f9c1fe46f291f0a308ee';
const EXPECTED_SOURCE_STORED_AT='1797362659837';
const SOURCE_FILES=Object.freeze([
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R1_READONLY.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R4_PROJECTION_DRAFT_READONLY.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs',
 'scripts/pc-writer/EARNINGS_R4_C_D1_DUAL_SOURCE_GATES.mjs',
 'scripts/pc-writer/d1.mjs',
 'scripts/pc-writer/d1-transient.mjs',
 'scripts/pc-writer/d1-diagnostics.mjs',
 'worker/earnings-companion-c-qfr-r1.mjs'
]);
const SHA40=/^[a-f0-9]{40}$/;
const SHA256=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);
const fail=code=>{throw Object.assign(new Error(code),{code});};
const exact=(value,keys)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));

export function validateQfrR4Request(event,env=process.env){
 const issue=event?.issue,repo=event?.repository;
 let body;
 try{body=JSON.parse(issue?.body??'');}catch{fail('QFR_R4_REQUEST_JSON_STOP');}
 if(event?.action!=='opened'||repo?.full_name!==CONTROL||repo?.id!==REPOSITORY_ID||
  repo?.private!==false||repo?.owner?.id!==OWNER_ID||repo?.owner?.login!==OWNER||
  env.GITHUB_REPOSITORY!==CONTROL||env.GITHUB_REF!=='refs/heads/main'||
  env.GITHUB_WORKFLOW_REF!==CONTROL+'/'+WORKFLOW+'@refs/heads/main'||
  env.GITHUB_RUN_ATTEMPT!=='1'||event?.sender?.id!==OWNER_ID||
  event?.sender?.login!==OWNER||issue?.user?.id!==OWNER_ID||
  issue?.user?.login!==OWNER||issue?.state!=='open'||issue?.pull_request!=null||
  issue?.title!==TITLE||!Number.isSafeInteger(issue?.number)||issue.number<1||
  !Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name===LABEL))
  fail('QFR_R4_OWNER_ORIGIN_STOP');
 const keys=['schema','requestId','operation','sourceRepository','sourceSha','confirmation'];
 if(!exact(body,keys)||body.schema!=='ZGMINI_QFR_R4_PREFLIGHT_V1'||
  !UUID.test(body.requestId??'')||body.operation!=='qfr-r4-d1-readonly-preflight'||
  body.sourceRepository!==PRODUCT||body.sourceSha!==PRODUCT_SHA||
  body.confirmation!=='QFR_R4_PREFLIGHT_NO_D1_ACCESS')
  fail('QFR_R4_REQUEST_PIN_STOP');
 return Object.freeze({issueNumber:issue.number,requestId:body.requestId,
  sourceSha:PRODUCT_SHA,expectedZipSha256:EXPECTED_ZIP_SHA,
  expectedSnapshotSha256:EXPECTED_SNAPSHOT_SHA,
  expectedSourceStoredAt:Number(EXPECTED_SOURCE_STORED_AT)});
}
export function parseQfrR4Text(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>32768)fail('QFR_R4_RESULT_SIZE_STOP');
 const rows={};
 for(const line of text.split(/\r?\n/)){
  const i=line.indexOf('=');
  if(i<1)continue;
  const key=line.slice(0,i),value=line.slice(i+1);
  if(!/^[A-Z0-9_]{1,64}$/.test(key)||value.length>16000||Object.hasOwn(rows,key))
   fail('QFR_R4_RESULT_TXT_INVALID');
  rows[key]=value;
 }
 return rows;
}
export function validateQfrR4Preflight(rows,expected={}){
 const storedAt=Number(rows?.SOURCE_STORED_AT);
 if(rows?.MODE!=='READ_ONLY_PREFLIGHT'||
  rows?.RESULT!=='PASS_QFR_D1_PREFLIGHT_NO_REMOTE_ACCESS'||
  rows?.SOURCE_GATES!=='PASS'||
  rows?.SOURCE_HTTP_REQUESTS!=='0'||rows?.PC_SQLITE_WRITES!=='0'||
  rows?.D1_QUERIES!=='0'||rows?.D1_WRITES!=='0'||
  rows?.EXISTING_BLS_D1_KEY_WRITES!=='0'||
  rows?.EXISTING_BEA_D1_KEY_WRITES!=='0'||
  rows?.E1_R4_SCORE_WRITES!=='0'||rows?.SCHEDULER_CHANGED!=='NO'||
  rows?.WORKER_DEPLOYED!=='NO'||rows?.PUBLIC_GET_VERIFIED!=='NO'||
  rows?.CONFIG_WRITES!=='0'||rows?.CONFIG_SOURCE_MATCH!=='YES'||
  !SHA40.test(rows?.PUBLISHER_SHA??'')||!SHA40.test(rows?.OPERATIONAL_SHA??'')||
  !SHA256.test(rows?.RAW_ZIP_SHA256??'')||
  !SHA256.test(rows?.SOURCE_VERSION??'')||
  !SHA256.test(rows?.PROJECTION_SHA256??'')||
  !Number.isSafeInteger(storedAt)||storedAt<=0||
  rows?.SOURCE_FRESHNESS!=='FRESH'||
  rows?.OBSERVED_THROUGH!=='2026-Q3'||
  !Number.isSafeInteger(Number(rows?.STORED_SNAPSHOTS_VERIFIED))||
  Number(rows.STORED_SNAPSHOTS_VERIFIED)<2||
  rows?.ROW_COUNT!=='1'||
  !Number.isFinite(Number(rows?.MANUFACTURING_AFTER_TAX_MARGIN_PCT)))
  fail('QFR_R4_READONLY_PREFLIGHT_NOT_VERIFIED');
 if(expected.zipSha256&&rows.RAW_ZIP_SHA256!==expected.zipSha256)
  fail('QFR_R4_RAW_ZIP_SOURCE_DRIFT');
 if(expected.snapshotSha256&&rows.SOURCE_VERSION!==expected.snapshotSha256)
  fail('QFR_R4_SNAPSHOT_SOURCE_DRIFT');
 if(expected.sourceStoredAt&&storedAt!==expected.sourceStoredAt)
  fail('QFR_R4_SOURCE_STORED_AT_DRIFT');
 return Object.freeze({
  publisherSha:rows.PUBLISHER_SHA,operationalSha:rows.OPERATIONAL_SHA,
  rawZipSha256:rows.RAW_ZIP_SHA256,sourceVersion:rows.SOURCE_VERSION,
  sourceStoredAt:storedAt,projectionSha256:rows.PROJECTION_SHA256,
  observedThrough:rows.OBSERVED_THROUGH,
  marginPct:Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),
  storedSnapshotsVerified:Number(rows.STORED_SNAPSHOTS_VERIFIED)
 });
}
function event(){
 const file=process.env.GITHUB_EVENT_PATH;
 if(!file)fail('QFR_R4_EVENT_PATH_MISSING');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>65536)fail('QFR_R4_EVENT_FILE_INVALID');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
function tempResultPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(typeof temp!=='string'||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))
  fail('QFR_R4_TEMP_CONTEXT_INVALID');
 return path.join(temp,'qfr-r4-preflight-'+run+'.json');
}
function writeResult(value){
 const file=tempResultPath(),fd=fs.openSync(file,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function git(cwd,args){
 return execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true,
  timeout:15000,maxBuffer:32768,stdio:['ignore','pipe','ignore'],
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}).trim();
}
function fixedScriptDir(workspace,request){
 const root=fs.realpathSync(path.join(workspace,'qfr-candidate'));
 if(git(root,['rev-parse','HEAD'])!==request.sourceSha)fail('QFR_R4_CANDIDATE_SHA_MISMATCH');
 if(git(root,['status','--porcelain','--untracked-files=all'])!=='')fail('QFR_R4_CANDIDATE_DIRTY');
 const rootPath=path.resolve(root);
 for(const relative of SOURCE_FILES){
  git(root,['ls-files','--error-unmatch','--',relative]);
  const target=path.join(root,...relative.split('/')),stat=fs.lstatSync(target);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)fail('QFR_R4_SOURCE_FILE_UNTRUSTED');
  const resolved=fs.realpathSync(target),rel=path.relative(rootPath,resolved);
  if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))fail('QFR_R4_SOURCE_PATH_ESCAPE');
 }
 return {root,scriptDir:path.join(root,'scripts','pc-writer')};
}
function requestShaForPublisher(scriptDir){
 const root=path.resolve(scriptDir,'../..');
 const sha=git(root,['rev-parse','HEAD']);
 if(sha!==PRODUCT_SHA)fail('QFR_R4_PUBLISHER_SHA_PIN_MISMATCH');
 return sha;
}
function runPreflight(scriptDir,env){
 const script=path.join(scriptDir,'EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs');
 const stat=fs.lstatSync(script);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)fail('QFR_R4_SCRIPT_UNTRUSTED');
 let stdout='',exitCode=0;
 try{
  stdout=execFileSync(NODE,[script,'--dry-run'],{
   cwd:scriptDir,encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:131072,
   env:{...env,ZGMINI_PC_HOME:DB_ROOT,
    ZGMINI_PUBLICATION_APPROVED_PUBLISHER_SHA:requestShaForPublisher(scriptDir)},stdio:['ignore','pipe','pipe']
  });
 }catch(error){
  stdout=Buffer.isBuffer(error?.stdout)?error.stdout.toString('utf8'):String(error?.stdout??'');
  exitCode=Number.isInteger(error?.status)?error.status:1;
 }
 const match=stdout.match(/(?:^|\r?\n)TXT_CREATED=([A-Za-z0-9_.-]{1,160}\.txt)(?:\r?\n|$)/);
 if(!match)fail('QFR_R4_RESULT_TXT_MISSING');
 const name=match[1];
 if(!name.startsWith('EARNINGS_CENSUS_QFR_R4_D1_RESULT_'))fail('QFR_R4_RESULT_FILENAME_INVALID');
 const file=path.join(scriptDir,name),resultStat=fs.lstatSync(file);
 if(!resultStat.isFile()||resultStat.isSymbolicLink()||resultStat.nlink!==1||
  resultStat.size<1||resultStat.size>32768)fail('QFR_R4_RESULT_FILE_UNTRUSTED');
 return {exitCode,rows:parseQfrR4Text(fs.readFileSync(file,'utf8'))};
}
function unknown(request,code){
 return {schema:'ZGMINI_QFR_R4_PREFLIGHT_RESULT_V1',issueNumber:request?.issueNumber??null,
  requestId:request?.requestId??null,status:'BLOCKED',code,
  sourceVersion:null,rawZipSha256:null,sourceStoredAt:null,
  sourceHttpRequests:0,pcSqliteWrites:0,d1Queries:0,d1Writes:0,
  scoreWrites:0,workerDeployments:0};
}
export async function runQfrR4Preflight({eventData=event(),env=process.env,workspace=env.GITHUB_WORKSPACE}={}){
 let request;
 try{
  request=validateQfrR4Request(eventData,env);
  if(!workspace||!path.isAbsolute(workspace))fail('QFR_R4_WORKSPACE_INVALID');
  if(typeof env.ZGMINI_EARNINGS_C_OPERATIONAL_ROOT!=='string'||
    !path.isAbsolute(env.ZGMINI_EARNINGS_C_OPERATIONAL_ROOT))fail('QFR_R4_OPERATIONAL_ROOT_NOT_CONFIGURED');
  const {scriptDir}=fixedScriptDir(workspace,request);
  const run=runPreflight(scriptDir,env);
  if(run.exitCode!==0)fail(safeCode(run.rows?.ERROR)?run.rows.ERROR:'QFR_R4_PREFLIGHT_EXIT_NONZERO');
  const readback=validateQfrR4Preflight(run.rows,{
   zipSha256:request.expectedZipSha256,snapshotSha256:request.expectedSnapshotSha256,
  sourceStoredAt:request.expectedSourceStoredAt
  });
  const result={schema:'ZGMINI_QFR_R4_PREFLIGHT_RESULT_V1',
   issueNumber:request.issueNumber,requestId:request.requestId,status:'PASS',
   code:'QFR_R4_READONLY_SOURCE_AND_D1_PREFLIGHT_VERIFIED',...readback,
   sourceHttpRequests:0,pcSqliteWrites:0,d1Queries:0,d1Writes:0,
   scoreWrites:0,workerDeployments:0,configWrites:0};
  writeResult(result);return result;
 }catch(error){
  const result=unknown(request,safeCode(error?.code)?error.code:'QFR_R4_PREFLIGHT_UNEXPECTED');
  try{writeResult(result);}catch{}
  return result;
 }
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 try{
  if(process.argv[2]==='--validate-request'){
   const request=validateQfrR4Request(event());
   if(typeof process.env.GITHUB_OUTPUT!=='string'||!path.isAbsolute(process.env.GITHUB_OUTPUT))
    fail('QFR_R4_OUTPUT_CONTEXT_MISSING');
   fs.appendFileSync(process.env.GITHUB_OUTPUT,'requestId='+request.requestId+String.fromCharCode(10)+'sourceSha='+request.sourceSha+String.fromCharCode(10),{encoding:'utf8',flag:'a'});
   console.log(JSON.stringify({status:'REQUEST_VERIFIED',issueNumber:request.issueNumber,sourceSha:request.sourceSha}));
  }else if(process.argv.length!==2)fail('QFR_R4_ARGUMENTS_INVALID');
  else{
   const result=await runQfrR4Preflight();
   console.log(JSON.stringify({status:result.status,code:result.code,
    issueNumber:result.issueNumber,requestId:result.requestId,
    observedThrough:result.observedThrough??null,marginPct:result.marginPct??null,
    d1Queries:0,d1Writes:0}));
   if(result.status!=='PASS')process.exitCode=1;
  }
 }catch(error){console.error(safeCode(error?.code)?error.code:'QFR_R4_PREFLIGHT_FAILED');process.exitCode=1;}
}
