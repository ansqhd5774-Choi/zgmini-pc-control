import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateQfrRequestEvent} from './execute.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const safeCode=x=>typeof x==='string'&&/^[A-Z0-9_]{1,96}$/.test(x);
const fail=code=>{throw Object.assign(Error(code),{code});};
function event(){
 const file=process.env.GITHUB_EVENT_PATH;
 if(!file)fail('QFR_PUBLIC_B_REPORT_EVENT_MISSING');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>65536)fail('QFR_PUBLIC_B_REPORT_EVENT_INVALID');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
function outputPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(typeof temp!=='string'||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))
  fail('QFR_PUBLIC_B_REPORT_TEMP_INVALID');
 return path.join(temp,'qfr-r2-public-'+run+'.json');
}
function readResult(issueNumber,requestId){
 try{
  const file=outputPath(),stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size<2||stat.size>16384)
   fail('QFR_PUBLIC_B_REPORT_FILE_UNTRUSTED');
  const value=JSON.parse(fs.readFileSync(file,'utf8'));
  if(value.schema!=='ZGMINI_QFR_PUBLIC_R2_RESULT_V1'||
   value.issueNumber!==issueNumber||value.requestId!==requestId)
   fail('QFR_PUBLIC_B_REPORT_BINDING_INVALID');
  return value;
 }catch(error){
  return {schema:'ZGMINI_QFR_PUBLIC_R2_RESULT_V1',issueNumber,requestId,
   status:'STATE_UNKNOWN',code:safeCode(error?.code)?error.code:'QFR_PUBLIC_B_RESULT_NOT_FOUND',
   sqliteCommitted:'UNKNOWN',d1Queries:0,d1Writes:0,scoreWrites:0,pageChanges:0,taskChanges:0};
 }
}
function format(value,request,issueNumber,runId){
 const lines=[
  '<!-- qfr-public-r2-result:'+issueNumber+':'+runId+' -->',
  '## QFR SQLite R2 / R3 단회 작업 결과',
  '',
  '- 요청: #'+issueNumber+' ('+request.requestId+')',
  '- 실행 결과: **'+value.status+' / '+(safeCode(value.code)?value.code:'QFR_RESULT_UNVERIFIED')+'**',
  '- 원본 SHA-256: `'+request.expectedSourceSha256+'`',
  '- SQLite Commit: '+(value.sqliteCommitted??'UNKNOWN'),
  '- D1 조회 / 쓰기: '+(value.d1Queries??0)+' / '+(value.d1Writes??0),
  '- 점수 / 페이지 / Task 변경: '+(value.scoreWrites??0)+' / '+(value.pageChanges??0)+' / '+(value.taskChanges??0)
 ];
 if(value.status==='PASS'&&value.readback){
  lines.push('- 관측 분기: '+value.readback.observedThrough);
  lines.push('- 저장 Snapshot/Chunk: '+value.priorSnapshots+'/'+value.priorChunks);
  lines.push('- 추가 Chunk/Snapshot: '+value.chunksInserted+'/'+value.snapshotsInserted);
  lines.push('- 저장본 검증 Snapshot 수: '+value.readback.storedSnapshotsVerified);
  lines.push('- Q2 개정 세후이익률: '+value.readback.q2MarginPct+'%');
  lines.push('- Q3 세후이익률: '+value.readback.q3MarginPct+'%');
  lines.push('- 분기 변화: '+value.readback.changePercentagePoints+'%p');
  lines.push('- sourceStoredAt: '+value.readback.sourceStoredAt);
  lines.push('- snapshot SHA-256: '+value.readback.snapshotSha256);
 }else{
  lines.push('');
  lines.push('완전한 PASS가 아닙니다. 동일 append를 재실행하지 말고 원본 로그와 저장본을 먼저 확인해야 합니다.');
  if(value.applySqliteCommitted)lines.push('- R2 apply 기록의 SQLite Commit: '+value.applySqliteCommitted);
  if(value.applyResult)lines.push('- R2 apply 원본 결과 코드: '+value.applyResult);
  if(value.readbackObserved===true)lines.push('- R3 readback은 일부 반환됐으나 최종 조건을 충족하지 못했습니다.');
 }
 lines.push('');
 lines.push('이 실행은 PC QFR SQLite append 및 저장본 R3 확인만 대상으로 했습니다. D1 게시, E1-R5 점수, 페이지 UI, Worker, Task cadence는 변경하지 않았습니다.');
 return lines.join('\n');
}
export async function reportQfrPublicR2({fetchImpl=fetch,env=process.env}={}){
 const request=validateQfrRequestEvent(event(),env);
 const number=Number(request.issueNumber),runId=env.GITHUB_RUN_ID;
 if(!/^[0-9]{1,20}$/.test(runId??''))fail('QFR_PUBLIC_B_REPORT_RUN_ID_INVALID');
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||token.length<20)fail('QFR_PUBLIC_B_REPORT_TOKEN_MISSING');
 const value=readResult(number,request.requestId);
 const marker='<!-- qfr-public-r2-result:'+number+':'+runId+' -->';
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,
  'x-github-api-version':'2022-11-28','content-type':'application/json'};
 const list=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+number+'/comments?per_page=100',{
  method:'GET',redirect:'error',headers});
 if(!list.ok)fail('QFR_PUBLIC_B_REPORT_COMMENT_READ_FAILED');
 const comments=await list.json();
 if(!Array.isArray(comments))fail('QFR_PUBLIC_B_REPORT_COMMENT_LIST_INVALID');
 if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker)))
  return {status:'ALREADY_REPORTED',issueNumber:number,runId};
 const response=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+number+'/comments',{
  method:'POST',redirect:'error',headers,
  body:JSON.stringify({body:format(value,request,number,runId)})});
 if(!response.ok)fail('QFR_PUBLIC_B_REPORT_COMMENT_CREATE_FAILED');
 const created=await response.json();
 if(!Number.isSafeInteger(created?.id)||typeof created.body!=='string'||!created.body.includes(marker))
  fail('QFR_PUBLIC_B_REPORT_COMMENT_READBACK_FAILED');
 return {status:'REPORTED',issueNumber:number,commentId:created.id,
  resultStatus:value.status,resultCode:value.code};
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
 try{console.log(JSON.stringify(await reportQfrPublicR2()));}
 catch(error){console.error(safeCode(error?.code)?error.code:'QFR_PUBLIC_B_REPORT_FAILED');process.exitCode=1;}
}
