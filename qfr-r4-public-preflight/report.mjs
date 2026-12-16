import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateQfrR4Request} from './execute.mjs';
const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);
const fail=code=>{throw Object.assign(Error(code),{code});};
function event(){
 const file=process.env.GITHUB_EVENT_PATH;
 if(!file)fail('QFR_R4_REPORT_EVENT_MISSING');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>65536)fail('QFR_R4_REPORT_EVENT_INVALID');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
function resultPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(typeof temp!=='string'||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))fail('QFR_R4_REPORT_TEMP_INVALID');
 return path.join(temp,'qfr-r4-preflight-'+run+'.json');
}
function readResult(issueNumber,requestId){
 try{
  const file=resultPath(),stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size<2||stat.size>16384)
   fail('QFR_R4_REPORT_FILE_UNTRUSTED');
  const v=JSON.parse(fs.readFileSync(file,'utf8'));
  if(v.schema!=='ZGMINI_QFR_R4_PREFLIGHT_RESULT_V1'||
   v.issueNumber!==issueNumber||v.requestId!==requestId)fail('QFR_R4_REPORT_BINDING_INVALID');
  return v;
 }catch(error){
  return {status:'BLOCKED',code:safeCode(error?.code)?error.code:'QFR_R4_RESULT_NOT_FOUND',
   sourceVersion:null,rawZipSha256:null,sourceStoredAt:null,
   sourceHttpRequests:0,pcSqliteWrites:0,d1Queries:0,d1Writes:0,scoreWrites:0,
   workerDeployments:0,configWrites:0};
 }
}
function body(v,request,number,runId){
 const lines=[
  '<!-- qfr-r4-readonly-preflight:'+number+':'+runId+' -->',
  '## QFR R4 D1 읽기 전용 사전검증 결과','',
  '- 요청: #'+number+' ('+request.requestId+')',
  '- 결과: **'+v.status+' / '+(safeCode(v.code)?v.code:'QFR_R4_RESULT_UNVERIFIED')+'**',
  '- 운영 Publisher SHA: '+(v.publisherSha??'UNVERIFIED'),
  '- Operational SHA: '+(v.operationalSha??'UNVERIFIED'),
  '- 최신 저장 관측: '+(v.observedThrough??'UNVERIFIED'),
  '- 원본 ZIP SHA-256: '+(v.rawZipSha256??'UNVERIFIED'),
  '- SQLite source snapshot SHA-256: '+(v.sourceVersion??'UNVERIFIED'),
  '- sourceStoredAt: '+(v.sourceStoredAt??'UNVERIFIED'),
  '- 세후이익률: '+(v.marginPct??'UNVERIFIED')+'%',
  '- 검증 저장 Snapshot: '+(v.storedSnapshotsVerified??0),
  '- HTTP 원본 호출 / PC SQLite 쓰기: '+(v.sourceHttpRequests??0)+' / '+(v.pcSqliteWrites??0),
  '- D1 조회 / 쓰기: '+(v.d1Queries??0)+' / '+(v.d1Writes??0),
  '- 점수 / Worker / 설정 변경: '+(v.scoreWrites??0)+' / '+(v.workerDeployments??0)+' / '+(v.configWrites??0),
  '',
  '이 요청은 D1에 접근하지 않는 사전검증 전용입니다. 게시 승인을 만들거나 게시를 실행하지 않았습니다.'
 ];
 if(v.status!=='PASS')lines.push('실패 또는 미검증 항목이 있으므로 동일 작업을 재실행하지 말고 첫 실패 원인을 확인해야 합니다.');
 return lines.join('\n');
}
export async function reportQfrR4Preflight({fetchImpl=fetch,env=process.env}={}){
 const request=validateQfrR4Request(event(),env),number=request.issueNumber,runId=env.GITHUB_RUN_ID;
 if(!/^[0-9]{1,20}$/.test(runId??''))fail('QFR_R4_REPORT_RUN_ID_INVALID');
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||token.length<20)fail('QFR_R4_REPORT_TOKEN_MISSING');
 const value=readResult(number,request.requestId);
 const marker='<!-- qfr-r4-readonly-preflight:'+number+':'+runId+' -->';
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,
  'x-github-api-version':'2022-11-28','content-type':'application/json'};
 const list=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+number+'/comments?per_page=100',{
  method:'GET',redirect:'error',headers});
 if(!list.ok)fail('QFR_R4_REPORT_COMMENT_READ_FAILED');
 const comments=await list.json();
 if(!Array.isArray(comments))fail('QFR_R4_REPORT_COMMENT_LIST_INVALID');
 if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker)))
  return {status:'ALREADY_REPORTED',issueNumber:number,runId};
 const response=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+number+'/comments',{
  method:'POST',redirect:'error',headers,body:JSON.stringify({body:body(value,request,number,runId)})});
 if(!response.ok)fail('QFR_R4_REPORT_COMMENT_CREATE_FAILED');
 const created=await response.json();
 if(!Number.isSafeInteger(created?.id)||typeof created.body!=='string'||!created.body.includes(marker))
  fail('QFR_R4_REPORT_COMMENT_READBACK_FAILED');
 return {status:'REPORTED',issueNumber:number,commentId:created.id,resultStatus:value.status,resultCode:value.code};
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 try{console.log(JSON.stringify(await reportQfrR4Preflight()));}
 catch(error){console.error(safeCode(error?.code)?error.code:'QFR_R4_REPORT_FAILED');process.exitCode=1;}
}
