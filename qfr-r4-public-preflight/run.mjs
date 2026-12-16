import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const REPOSITORY_ID=1442936296;
const OWNER_ID=327938088;
const WORKFLOW='.github/workflows/qfr-r4-public-preflight-once.yml';
const TITLE='qfr-r4-public-preflight-once';
const LABEL='pc-writer-b-install';
const PRODUCT='ansqhd5774-Choi/zgmini';
const PRODUCT_SHA='50511618c76fc1da69ade646e0226ad169bbe025';
const SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const SOURCE_VERSION='310d555fbd43277cabcba993f69eacfe95829ff2ae30f9c1fe46f291f0a308ee';
const SOURCE_STORED_AT='1797362659837';
const OBSERVED='2026-Q3';
const KEY='detail:earnings-recession-indicators:census-qfr-mfg-margin:v1';
const NODE='E:/ZGmini/runtime/node.exe';
const SAFE=/^[A-Z0-9_]{1,100}$/;
const fail=code=>{throw Object.assign(Error(code),{code});};

export function validateQfrR4PreflightEvent(event,env=process.env){
 const repo=event?.repository,issue=event?.issue;
 if(event?.action!=='opened'||repo?.id!==REPOSITORY_ID||repo?.full_name!==CONTROL||
  repo?.private!==false||repo?.owner?.id!==OWNER_ID||repo?.owner?.login!==OWNER||
  env.GITHUB_REPOSITORY!==CONTROL||env.GITHUB_REF!=='refs/heads/main'||
  env.GITHUB_WORKFLOW_REF!==CONTROL+'/'+WORKFLOW+'@refs/heads/main'||
  env.GITHUB_RUN_ATTEMPT!=='1'||event?.sender?.id!==OWNER_ID||
  event?.sender?.login!==OWNER||issue?.user?.id!==OWNER_ID||
  issue?.user?.login!==OWNER||issue?.state!=='open'||issue?.pull_request!=null||
  issue?.title!==TITLE||!Number.isSafeInteger(issue?.number)||
  !Array.isArray(issue?.labels)||!issue.labels.some(x=>x?.name===LABEL))
  fail('QFR_R4_PREFLIGHT_OWNER_ORIGIN_STOP');
 let body;try{body=JSON.parse(issue.body);}catch{fail('QFR_R4_PREFLIGHT_REQUEST_JSON_STOP');}
 const keys=['schema','requestId','sourceRepository','sourceSha','sourceSha256',
  'sourceVersion','sourceStoredAt','observedThrough','snapshotKey','mode'];
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||
  keys.some(k=>!Object.hasOwn(body,k))||body.schema!=='ZGMINI_QFR_R4_PREFLIGHT_V1'||
  !/^[a-f0-9-]{36}$/.test(body.requestId??'')||body.sourceRepository!==PRODUCT||
  body.sourceSha!==PRODUCT_SHA||body.sourceSha256!==SOURCE_SHA||
  body.sourceVersion!==SOURCE_VERSION||body.sourceStoredAt!==SOURCE_STORED_AT||
  body.observedThrough!==OBSERVED||body.snapshotKey!==KEY||body.mode!=='READ_ONLY_PREFLIGHT')
  fail('QFR_R4_PREFLIGHT_SOURCE_PIN_STOP');
 return Object.freeze({issueNumber:issue.number,requestId:body.requestId,
  sourceSha:PRODUCT_SHA,sourceSha256:SOURCE_SHA,sourceVersion:SOURCE_VERSION,
  sourceStoredAt:SOURCE_STORED_AT,observedThrough:OBSERVED,snapshotKey:KEY});
}
export function parseQfrR4Rows(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>32768)fail('QFR_R4_PREFLIGHT_RESULT_SIZE_STOP');
 const rows={};
 for(const line of text.split(/\r?\n/)){
  const i=line.indexOf('=');if(i<1)continue;
  const k=line.slice(0,i),v=line.slice(i+1);
  if(!/^[A-Z0-9_]{1,64}$/.test(k)||v.length>4096||Object.hasOwn(rows,k))
   fail('QFR_R4_PREFLIGHT_RESULT_INVALID');
  rows[k]=v;
 }
 return rows;
}
export function validateQfrR4Rows(rows,pin){
 const expected=[
  ['MODE','READ_ONLY_PREFLIGHT'],['SNAPSHOT_KEY',KEY],['SOURCE_GATES','PASS'],
  ['CONFIG_SOURCE_MATCH','YES'],['SOURCE_HTTP_REQUESTS','0'],
  ['PC_SQLITE_WRITES','0'],['D1_QUERIES','0'],['D1_WRITES','0'],
  ['E1_R4_SCORE_WRITES','0'],['SCHEDULER_CHANGED','NO'],
  ['WORKER_DEPLOYED','NO'],['PUBLIC_GET_VERIFIED','NO'],
  ['RAW_ZIP_SHA256',SOURCE_SHA],['SOURCE_VERSION',SOURCE_VERSION],
  ['SOURCE_STORED_AT',SOURCE_STORED_AT],['OBSERVED_THROUGH',OBSERVED],
  ['SOURCE_FRESHNESS','FRESH'],['RESULT','PASS_QFR_D1_PREFLIGHT_NO_REMOTE_ACCESS']
 ];
 for(const [k,v] of expected)if(rows?.[k]!==v)fail('QFR_R4_PREFLIGHT_'+k+'_MISMATCH');
 for(const k of ['PUBLISHER_SHA','OPERATIONAL_SHA']){
  if(!/^[a-f0-9]{40}$/.test(rows[k]??''))fail('QFR_R4_PREFLIGHT_'+k+'_INVALID');
 }
 if(rows.PUBLISHER_SHA!==pin.sourceSha)fail('QFR_R4_PREFLIGHT_PUBLISHER_SOURCE_MISMATCH');
 if(!/^\d+$/.test(rows.STORED_SNAPSHOTS_VERIFIED??'')||
  Number(rows.STORED_SNAPSHOTS_VERIFIED)<2)fail('QFR_R4_PREFLIGHT_STORED_SNAPSHOTS_INVALID');
 if(!/^\d+(?:\.\d+)?$/.test(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT??'')||
  Math.abs(Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT)-18.8920731063226)>1e-10)
  fail('QFR_R4_PREFLIGHT_Q3_VALUE_MISMATCH');
 if(!/^[a-f0-9]{64}$/.test(rows.PROJECTION_SHA256??''))fail('QFR_R4_PREFLIGHT_PROJECTION_SHA_INVALID');
 return Object.freeze({publisherSha:rows.PUBLISHER_SHA,operationalSha:rows.OPERATIONAL_SHA,
  rawZipSha256:rows.RAW_ZIP_SHA256,sourceVersion:rows.SOURCE_VERSION,
  sourceStoredAt:Number(rows.SOURCE_STORED_AT),observedThrough:rows.OBSERVED_THROUGH,
  storedSnapshotsVerified:Number(rows.STORED_SNAPSHOTS_VERIFIED),
  marginPct:Number(rows.MANUFACTURING_AFTER_TAX_MARGIN_PCT),
  projectionSha256:rows.PROJECTION_SHA256,snapshotKey:rows.SNAPSHOT_KEY});
}
function eventFromFile(){
 const f=process.env.GITHUB_EVENT_PATH;if(!f)fail('QFR_R4_PREFLIGHT_EVENT_MISSING');
 const s=fs.lstatSync(f);if(!s.isFile()||s.isSymbolicLink()||s.size>65536)fail('QFR_R4_PREFLIGHT_EVENT_FILE_INVALID');
 return JSON.parse(fs.readFileSync(f,'utf8'));
}
function safeTempFile(){
 const dir=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(!dir||!path.isAbsolute(dir)||!/^[0-9]{1,20}$/.test(run??''))fail('QFR_R4_PREFLIGHT_TEMP_INVALID');
 return path.join(dir,'qfr-r4-preflight-'+run+'.json');
}
function runDryRun(workspace,pin){
 const candidate=path.join(workspace,'qfr-candidate');
 const root=fs.realpathSync(candidate);
 const actual=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8',windowsHide:true,timeout:15000}).trim();
 if(actual!==pin.sourceSha)fail('QFR_R4_PREFLIGHT_CHECKOUT_SHA_MISMATCH');
 const clean=execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=all'],{encoding:'utf8',windowsHide:true,timeout:15000}).trim();
 if(clean)fail('QFR_R4_PREFLIGHT_CHECKOUT_DIRTY');
 const resultDir=process.env.RUNNER_TEMP;if(!resultDir||!fs.statSync(resultDir).isDirectory())fail('QFR_R4_PREFLIGHT_RESULT_DIR_INVALID');
 const script=path.join(root,'scripts','pc-writer','EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs');
 const st=fs.lstatSync(script);if(!st.isFile()||st.isSymbolicLink())fail('QFR_R4_PREFLIGHT_SCRIPT_UNTRUSTED');
 let stdout='';
 try{
  stdout=execFileSync(NODE,[script,'--dry-run'],{
   cwd:path.dirname(script),encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:65536,
   env:{...process.env,ZGMINI_PC_HOME:'E:/ZGmini/data/pc-writer',
    ZGMINI_PUBLICATION_APPROVED_PUBLISHER_SHA:pin.sourceSha,
    ZGMINI_EARNINGS_C_LOG_DIR:resultDir},
   stdio:['ignore','pipe','pipe']
  });
 }catch(e){stdout=Buffer.isBuffer(e?.stdout)?e.stdout.toString('utf8'):String(e?.stdout??'');}
 const match=stdout.match(/(?:^|\r?\n)TXT_CREATED=([A-Za-z0-9_.-]{1,160}\.txt)(?:\r?\n|$)/);
 if(!match)fail('QFR_R4_PREFLIGHT_RESULT_FILE_MISSING');
 const file=path.join(resultDir,match[1]),fsStat=fs.lstatSync(file);
 if(!fsStat.isFile()||fsStat.isSymbolicLink()||fsStat.size>32768)fail('QFR_R4_PREFLIGHT_RESULT_FILE_UNTRUSTED');
 const rows=parseQfrR4Rows(fs.readFileSync(file,'utf8'));
 const result=validateQfrR4Rows(rows,pin);
 if(Number(rows.D1_QUERIES)!==0||Number(rows.D1_WRITES)!==0)fail('QFR_R4_PREFLIGHT_REMOTE_ACCESS_NONZERO');
 return {rows,result};
}
function writeResult(value){
 const file=safeTempFile(),fd=fs.openSync(file,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
export async function runQfrR4Preflight({event=eventFromFile(),env=process.env,workspace=env.GITHUB_WORKSPACE}={}){
 let pin=null,result;
 try{
  pin=validateQfrR4PreflightEvent(event,env);
  if(!workspace||!path.isAbsolute(workspace))fail('QFR_R4_PREFLIGHT_WORKSPACE_INVALID');
  const ran=runDryRun(workspace,pin);
  result={schema:'ZGMINI_QFR_R4_PREFLIGHT_RESULT_V1',issueNumber:pin.issueNumber,
   requestId:pin.requestId,status:'PASS',code:'QFR_R4_DUAL_SOURCE_READONLY_PREFLIGHT_PASS',
   evidence:ran.result,d1Queries:0,d1Writes:0,sqliteWrites:0,scoreWrites:0,pageChanges:0,
   workerDeployments:0,taskChanges:0,applyExecuted:false};
 }catch(error){
  result={schema:'ZGMINI_QFR_R4_PREFLIGHT_RESULT_V1',issueNumber:pin?.issueNumber??event?.issue?.number??null,
   requestId:pin?.requestId??null,status:'BLOCKED',code:/^[A-Z0-9_]{1,100}$/.test(error?.code??'')?error.code:'QFR_R4_PREFLIGHT_FAILED',
   d1Queries:0,d1Writes:0,sqliteWrites:0,scoreWrites:0,pageChanges:0,workerDeployments:0,taskChanges:0,applyExecuted:false};
 }
 writeResult(result);return result;
}
export function formatComment(result){
 const e=result.evidence;
 const rows=[
  '<!-- qfr-r4-preflight:'+result.issueNumber+':'+result.requestId+' -->',
  '## QFR R4 Dual-source / D1 read-only preflight',
  '',
  '- Result: **'+result.status+' / '+result.code+'**',
  '- SQLite source SHA-256: `'+(e?.rawZipSha256??SOURCE_SHA)+'`',
  '- Stored snapshot version: `'+(e?.sourceVersion??SOURCE_VERSION)+'`',
  '- sourceStoredAt: '+(e?.sourceStoredAt??SOURCE_STORED_AT),
  '- Observed through: '+(e?.observedThrough??OBSERVED),
  '- Publisher SHA: '+(e?.publisherSha??'NOT_VERIFIED'),
  '- Operational SHA: '+(e?.operationalSha??'NOT_VERIFIED'),
  '- Verified snapshots: '+(e?.storedSnapshotsVerified??'NOT_VERIFIED'),
  '- Q3 margin: '+(e?.marginPct??'NOT_VERIFIED')+'%',
  '- D1 queries / writes: 0 / 0',
  '- SQLite writes: 0',
  '- Score / page / Worker / Task changes: 0',
  '- APPLY executed: NO'
 ];
 rows.push('',result.status==='PASS'
  ?'This is preflight evidence only. It is not a D1 publication approval.'
  :'No D1/SQLite apply was executed. Investigate the exact failure code before retry.');
 return rows.join('\n');
}
export async function publishQfrR4Report(result,env=process.env,fetchImpl=fetch){
 const event=eventFromFile(),pin=validateQfrR4PreflightEvent(event,env);
 const token=env.GITHUB_TOKEN;if(typeof token!=='string'||token.length<20)fail('QFR_R4_PREFLIGHT_REPORT_TOKEN_MISSING');
 const marker='<!-- qfr-r4-preflight:'+pin.issueNumber+':'+pin.requestId+' -->';
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,
  'x-github-api-version':'2022-11-28','content-type':'application/json'};
 const list=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+pin.issueNumber+'/comments?per_page=100',{headers,redirect:'error'});
 if(!list.ok)fail('QFR_R4_PREFLIGHT_COMMENT_READ_FAILED');
 const comments=await list.json();if(!Array.isArray(comments))fail('QFR_R4_PREFLIGHT_COMMENT_LIST_INVALID');
 if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker)))return {status:'ALREADY_REPORTED'};
 const response=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+pin.issueNumber+'/comments',{
  method:'POST',redirect:'error',headers,body:JSON.stringify({body:formatComment(result)})});
 if(!response.ok)fail('QFR_R4_PREFLIGHT_COMMENT_CREATE_FAILED');
 const created=await response.json();if(!Number.isSafeInteger(created?.id)||!created?.body?.includes(marker))
  fail('QFR_R4_PREFLIGHT_COMMENT_READBACK_FAILED');
 return {status:'REPORTED',commentId:created.id,resultStatus:result.status,resultCode:result.code};
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 try{
  const result=await runQfrR4Preflight();
  writeResult(result);
  console.log(JSON.stringify({status:result.status,code:result.code,issueNumber:result.issueNumber,
   applyExecuted:false,d1Writes:0}));
  await publishQfrR4Report(result);
  if(result.status!=='PASS')process.exitCode=1;
 }catch(error){console.error(SAFE.test(error?.code??'')?error.code:'QFR_R4_PREFLIGHT_RUNNER_FAILED');process.exitCode=1;}
}
