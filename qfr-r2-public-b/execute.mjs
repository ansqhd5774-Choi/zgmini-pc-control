import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const OWNER='ansqhd5774-Choi';
const REPOSITORY_ID=1442936296;
const OWNER_ID=327938088;
const WORKFLOW='.github/workflows/qfr-r2-public-b-once.yml';
const TITLE='qfr-r2-public-sqlite-append-once';
const LABEL='pc-writer-b-install';
const PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const DB_ROOT='E:/ZGmini/data/pc-writer';
const NODE='E:/ZGmini/runtime/node.exe';
const EXPECTED_HISTORY=Object.freeze({
 '2025-Q3':12.207306261622787,
 '2025-Q4':11.255141981958497,
 '2026-Q1':13.847044432776318,
 '2026-Q2':15.296910905034235,
 '2026-Q3':18.8920731063226
});
const REQUIRED=Object.freeze([
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R1_READONLY.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs',
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs',
 'worker/earnings-companion-c-qfr-r1.mjs'
]);
const SHA=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);
const fail=code=>{throw Object.assign(new Error(code),{code});};
const exact=(value,keys)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-11;

export function validateQfrRequestEvent(event,env=process.env){
 const issue=event?.issue,repo=event?.repository,owner=repo?.owner;
 if(event?.action!=='opened'||repo?.full_name!==CONTROL||repo?.id!==REPOSITORY_ID||
  repo?.private!==false||owner?.id!==OWNER_ID||owner?.login!==OWNER||
  env.GITHUB_REPOSITORY!==CONTROL||env.GITHUB_REF!=='refs/heads/main'||
  env.GITHUB_WORKFLOW_REF!==CONTROL+'/'+WORKFLOW+'@refs/heads/main'||
  env.GITHUB_RUN_ATTEMPT!=='1'||
  event?.sender?.id!==OWNER_ID||event?.sender?.login!==OWNER||
  issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||
  issue?.state!=='open'||issue?.pull_request!=null||issue?.title!==TITLE||
  !Number.isSafeInteger(issue?.number)||issue.number<1||
  !Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name===LABEL))
  fail('QFR_PUBLIC_B_OWNER_ORIGIN_STOP');
 let body;
 try{body=JSON.parse(issue.body);}catch{fail('QFR_PUBLIC_B_REQUEST_JSON_STOP');}
 const keys=['schema','requestId','operation','sourceRepository','sourceSha',
  'expectedSourceSha256','confirmation'];
 if(!exact(body,keys)||body.schema!=='ZGMINI_QFR_PUBLIC_R2_B_V1'||
  !UUID.test(body.requestId??'')||body.operation!=='qfr-r2-sqlite-append-once'||
  body.sourceRepository!==PRODUCT||body.sourceSha!==PRODUCT_SHA||
  body.expectedSourceSha256!==SOURCE_SHA||
  body.confirmation!=='QFR_R2_APPEND_TO_PC_SQLITE_ONLY')
  fail('QFR_PUBLIC_B_REQUEST_PIN_STOP');
 return Object.freeze({issueNumber:issue.number,requestId:body.requestId,
  sourceRepository:PRODUCT,sourceSha:PRODUCT_SHA,expectedSourceSha256:SOURCE_SHA});
}

export function parseQfrResultTxt(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>32768)fail('QFR_PUBLIC_B_RESULT_TXT_SIZE_STOP');
 const rows={};
 for(const line of text.split(/\r?\n/)){
  const i=line.indexOf('=');
  if(i<1)continue;
  const key=line.slice(0,i),value=line.slice(i+1);
  if(!/^[A-Z0-9_]{1,64}$/.test(key)||value.length>16000||Object.hasOwn(rows,key))
   fail('QFR_PUBLIC_B_RESULT_TXT_INVALID');
  rows[key]=value;
 }
 return rows;
}
export function validateQfrPreflight(rows,expectedSha=SOURCE_SHA){
 if(!rows||rows.RESULT!=='PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE'||
  rows.MODE!=='READ_ONLY_PREFLIGHT'||rows.SOURCE_SHA256!==expectedSha||
  rows.OBSERVED_THROUGH!=='2026-Q3'||rows.SQLITE_COMMITTED!=='NO'||
  rows.PRIOR_CENSUS_SNAPSHOTS!=='1'||rows.PRIOR_CENSUS_CHUNKS!=='1'||
  rows.D1_WRITES!=='0'||rows.WEB_DEPLOYMENTS!=='0'||rows.SCORE_WRITES!=='0')
  fail('QFR_PUBLIC_B_R2_PREFLIGHT_NOT_VERIFIED');
 return true;
}
export function validateQfrAppend(rows,expectedSha=SOURCE_SHA){
 if(!rows||rows.RESULT!=='PASS_QFR_SQLITE_APPEND_READBACK'||
  rows.MODE!=='MANUALLY_CONFIRMED_APPEND_ONLY'||
  rows.EXPECTED_SOURCE_SHA256!==expectedSha||rows.SOURCE_SHA256!==expectedSha||
  rows.OBSERVED_THROUGH!=='2026-Q3'||rows.SQLITE_COMMITTED!=='YES'||
  rows.RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE!=='YES'||
  rows.PRIOR_CENSUS_SNAPSHOTS!=='1'||rows.PRIOR_CENSUS_CHUNKS!=='1'||
  rows.CHUNKS_INSERTED!=='1'||rows.SNAPSHOTS_INSERTED!=='1'||
  rows.D1_WRITES!=='0'||rows.WEB_DEPLOYMENTS!=='0'||rows.SCORE_WRITES!=='0'||
  rows.SQLITE_DELETIONS_OR_REPLACEMENTS!=='0'||rows.SCHEMA_MIGRATIONS!=='0')
  fail('QFR_PUBLIC_B_R2_APPEND_NOT_VERIFIED');
 return true;
}
export function validateQfrR3Readback(rows,expectedSha=SOURCE_SHA){
 if(!rows||rows.RESULT!=='PASS_QFR_STORED_READONLY_PREVIEW'||
  rows.MODE!=='PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY'||
  rows.SOURCE_HTTP_REQUESTS!=='0'||rows.PC_SQLITE_WRITES!=='0'||
  rows.D1_WRITES!=='0'||rows.SCORE_WRITES!=='0'||rows.WEB_DEPLOYMENTS!=='0'||
  rows.SOURCE_SHA256!==expectedSha||rows.OBSERVED_THROUGH!=='2026-Q3'||
  !SHA.test(rows.SNAPSHOT_SHA256??'')||
  !/^\d+$/.test(rows.STORED_SNAPSHOTS_VERIFIED??'')||
  Number(rows.STORED_SNAPSHOTS_VERIFIED)<2||
  !/^\d+$/.test(rows.LATEST_QUARTER_VERSIONS??'')||
  Number(rows.LATEST_QUARTER_VERSIONS)<1||
  !Number.isSafeInteger(Number(rows.SOURCE_STORED_AT))||Number(rows.SOURCE_STORED_AT)<=0||
  !Number.isFinite(Date.parse(rows.SOURCE_RETRIEVED_AT??''))||
  !/07-Dec-26/.test(rows.SOURCE_DATA_UPDATED_ON??'')||
  !near(Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),EXPECTED_HISTORY['2026-Q3'])||
  !near(Number(rows.PREVIOUS_QUARTER_MARGIN_PCT),EXPECTED_HISTORY['2026-Q2'])||
  !near(Number(rows.CHANGE_PERCENTAGE_POINTS),EXPECTED_HISTORY['2026-Q3']-EXPECTED_HISTORY['2026-Q2']))
  fail('QFR_PUBLIC_B_R3_READBACK_NOT_VERIFIED');
 let history;
 try{history=JSON.parse(rows.HISTORY_JSON);}catch{fail('QFR_PUBLIC_B_R3_HISTORY_INVALID');}
 if(!Array.isArray(history)||history.length!==5||
  history.some((x,i)=>x?.period!==Object.keys(EXPECTED_HISTORY)[i]||
   !near(Number(x.afterTaxProfitMarginPct),Object.values(EXPECTED_HISTORY)[i])))
  fail('QFR_PUBLIC_B_R3_HISTORY_MISMATCH');
 return Object.freeze({
  observedThrough:rows.OBSERVED_THROUGH,sourceSha256:rows.SOURCE_SHA256,
  sourceRetrievedAt:rows.SOURCE_RETRIEVED_AT,sourceStoredAt:Number(rows.SOURCE_STORED_AT),
  snapshotSha256:rows.SNAPSHOT_SHA256,storedSnapshotsVerified:Number(rows.STORED_SNAPSHOTS_VERIFIED),
  latestQuarterVersions:Number(rows.LATEST_QUARTER_VERSIONS),
  q2MarginPct:Number(rows.PREVIOUS_QUARTER_MARGIN_PCT),
  q3MarginPct:Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),
  changePercentagePoints:Number(rows.CHANGE_PERCENTAGE_POINTS)
 });
}
function safeEvent(){
 const file=process.env.GITHUB_EVENT_PATH;
 if(!file)fail('QFR_PUBLIC_B_EVENT_PATH_MISSING');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>65536)fail('QFR_PUBLIC_B_EVENT_FILE_INVALID');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
export function writeQfrCheckoutOutputs(event=safeEvent(),env=process.env){
 const request=validateQfrRequestEvent(event,env);
 if(typeof env.GITHUB_OUTPUT!=='string'||!path.isAbsolute(env.GITHUB_OUTPUT))
  fail('QFR_PUBLIC_B_OUTPUT_CONTEXT_MISSING');
 fs.appendFileSync(env.GITHUB_OUTPUT,'sourceSha='+request.sourceSha+'\nrequestId='+request.requestId+'\n',
  {encoding:'utf8',flag:'a'});
 return request;
}
function git(cwd,args){
 return execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true,
  timeout:15000,maxBuffer:32768,stdio:['ignore','pipe','ignore'],
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}).trim();
}
function candidateScriptDir(workspace,request){
 const root=fs.realpathSync(path.join(workspace,'qfr-candidate'));
 if(git(root,['rev-parse','HEAD'])!==request.sourceSha)fail('QFR_PUBLIC_B_CANDIDATE_SHA_MISMATCH');
 if(git(root,['status','--porcelain','--untracked-files=all'])!=='')
  fail('QFR_PUBLIC_B_CANDIDATE_DIRTY');
 const rootPath=path.resolve(root);
 for(const relative of REQUIRED){
  git(root,['ls-files','--error-unmatch','--',relative]);
  const target=path.join(root,...relative.split('/'));
  const stat=fs.lstatSync(target);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)
   fail('QFR_PUBLIC_B_SOURCE_FILE_UNTRUSTED');
  const resolved=fs.realpathSync(target),rel=path.relative(rootPath,resolved);
  if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))
   fail('QFR_PUBLIC_B_SOURCE_PATH_ESCAPE');
 }
 return path.join(root,'scripts','pc-writer');
}
function runFixedChild(scriptDir,file,args=[]){
 const filePath=path.join(scriptDir,file);
 const stat=fs.lstatSync(filePath);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)fail('QFR_PUBLIC_B_SCRIPT_UNTRUSTED');
 let stdout='',exitCode=0;
 try{
  stdout=execFileSync(NODE,[filePath,...args],{
   cwd:scriptDir,encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:131072,
   env:{...process.env,ZGMINI_PC_HOME:DB_ROOT},
   stdio:['ignore','pipe','pipe']
  });
 }catch(error){
  stdout=Buffer.isBuffer(error?.stdout)?error.stdout.toString('utf8'):String(error?.stdout??'');
  exitCode=Number.isInteger(error?.status)?error.status:1;
 }
 const match=stdout.match(/(?:^|\r?\n)TXT_CREATED=([A-Za-z0-9_.-]{1,160}\.txt)(?:\r?\n|$)/);
 if(!match)return {exitCode,rows:null,stdoutStatus:stdout.split(/\r?\n/).filter(x=>/^RESULT=|^ERROR=/.test(x)).slice(0,4)};
 const name=match[1];
 const expectedPrefix=file.includes('_R2_')?'EARNINGS_CENSUS_QFR_R2_STORE_RESULT_':
  'EARNINGS_CENSUS_QFR_R3_STORED_RESULT_';
 if(!name.startsWith(expectedPrefix))fail('QFR_PUBLIC_B_RESULT_FILENAME_INVALID');
 const resultPath=path.join(scriptDir,name),resultStat=fs.lstatSync(resultPath);
 if(!resultStat.isFile()||resultStat.isSymbolicLink()||resultStat.nlink!==1||
  resultStat.size<1||resultStat.size>32768)fail('QFR_PUBLIC_B_RESULT_FILE_UNTRUSTED');
 return {exitCode,rows:parseQfrResultTxt(fs.readFileSync(resultPath,'utf8'))};
}
function tempResultPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(typeof temp!=='string'||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))
  fail('QFR_PUBLIC_B_TEMP_CONTEXT_INVALID');
 return path.join(temp,'qfr-r2-public-'+run+'.json');
}
function writeResult(value){
 const file=tempResultPath(),bytes=Buffer.from(JSON.stringify(value));
 const fd=fs.openSync(file,'wx',0o600);
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function unknownResult(request,code,extra={}){
 return {schema:'ZGMINI_QFR_PUBLIC_R2_RESULT_V1',issueNumber:request?.issueNumber??null,
  requestId:request?.requestId??null,status:'STATE_UNKNOWN',code,
  sqliteCommitted:'UNKNOWN',d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,
  taskChanges:0,...extra};
}
export async function runQfrPublicR2Once({event=safeEvent(),env=process.env,workspace=env.GITHUB_WORKSPACE}={}){
 let request;
 try{
  request=validateQfrRequestEvent(event,env);
  if(!workspace||!path.isAbsolute(workspace))fail('QFR_PUBLIC_B_WORKSPACE_INVALID');
  const scriptDir=candidateScriptDir(workspace,request);
  const preflight=runFixedChild(scriptDir,'EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs');
  if(preflight.exitCode!==0) {
   const result={schema:'ZGMINI_QFR_PUBLIC_R2_RESULT_V1',issueNumber:request.issueNumber,
    requestId:request.requestId,status:'BLOCKED',code:'QFR_R2_PREFLIGHT_PROCESS_FAILED',
    preflightResult:preflight.rows?.RESULT??'UNAVAILABLE',sqliteCommitted:'NO',
    d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,taskChanges:0};
   writeResult(result);return result;
  }
  validateQfrPreflight(preflight.rows,request.expectedSourceSha256);
  // R2 result filenames are UTC-second based. Keep the dry-run and apply receipts distinct.
  await new Promise(resolve=>setTimeout(resolve,1100));
  let apply={exitCode:1,rows:null};
  try{
   apply=runFixedChild(scriptDir,'EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND.mjs',[
    '--apply','--confirm-census-qfr-sqlite-append',
    '--expected-source-sha256',request.expectedSourceSha256
   ]);
  }catch{/* Do not retry an append with an uncertain result. */}
  // Regardless of apply outcome, reconcile once using the read-only R3 path.
  let preview={exitCode:1,rows:null};
  try{preview=runFixedChild(scriptDir,'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs');}
  catch{/* R3 is read-only; retain UNKNOWN and never repeat the write. */}
  let stored=null,storedError=null;
  try{if(preview.exitCode!==0)fail('QFR_R3_PROCESS_FAILED');stored=validateQfrR3Readback(preview.rows,request.expectedSourceSha256);}
  catch(error){storedError=safeCode(error?.code)?error.code:'QFR_R3_READBACK_FAILED';}
  let applied=false;
  try{if(apply.exitCode===0){validateQfrAppend(apply.rows,request.expectedSourceSha256);applied=true;}}
  catch{/* preserve exact apply receipt as STATE_UNKNOWN; never retry */}
  if(!applied||!stored){
   const result=unknownResult(request,storedError??'QFR_R2_APPLY_OUTCOME_UNVERIFIED',{
    applyResult:apply.rows?.RESULT??'UNAVAILABLE',
    applySqliteCommitted:apply.rows?.SQLITE_COMMITTED??'UNKNOWN',
    readbackObserved:!!stored,readback:stored,
    d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,taskChanges:0});
   writeResult(result);return result;
  }
  const result={schema:'ZGMINI_QFR_PUBLIC_R2_RESULT_V1',issueNumber:request.issueNumber,
   requestId:request.requestId,status:'PASS',code:'QFR_R2_APPENDED_AND_R3_READBACK_VERIFIED',
   expectedSourceSha256:request.expectedSourceSha256,
   priorSnapshots:1,priorChunks:1,chunksInserted:1,snapshotsInserted:1,
   sqliteCommitted:'YES',readback:stored,
   d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,taskChanges:0};
  writeResult(result);return result;
 }catch(error){
  const result=request?unknownResult(request,safeCode(error?.code)?error.code:'QFR_PUBLIC_B_EXECUTION_UNEXPECTED'):
   {schema:'ZGMINI_QFR_PUBLIC_R2_RESULT_V1',issueNumber:null,requestId:null,
    status:'BLOCKED',code:safeCode(error?.code)?error.code:'QFR_PUBLIC_B_REQUEST_NOT_ADMITTED',
    sqliteCommitted:'NOT_STARTED',d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,taskChanges:0};
  try{writeResult(result);}catch{/* no second operational attempt */}
  return result;
 }
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 try{
  if(process.argv[2]==='--validate-request'){
   const request=writeQfrCheckoutOutputs();
   console.log(JSON.stringify({status:'REQUEST_VERIFIED',sourceSha:request.sourceSha,issueNumber:request.issueNumber}));
  }else{
   const result=await runQfrPublicR2Once();
   console.log(JSON.stringify({status:result.status,code:result.code,
    issueNumber:result.issueNumber,requestId:result.requestId,
    observedThrough:result.readback?.observedThrough??null,
    sqliteCommitted:result.sqliteCommitted??null,d1Writes:0,scoreWrites:0}));
   if(result.status!=='PASS')process.exitCode=1;
  }
 }catch(error){console.error(safeCode(error?.code)?error.code:'QFR_PUBLIC_B_RUNNER_FAILED');process.exitCode=1;}
}
