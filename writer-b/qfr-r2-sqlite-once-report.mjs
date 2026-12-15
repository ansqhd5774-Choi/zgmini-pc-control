import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const TITLE='qfr-r2-sqlite-append-once';
const LABEL='pc-writer-b-install';
const safe=s=>typeof s==='string'&&/^[A-Z0-9_]{1,96}$/.test(s);
const fail=code=>{throw Object.assign(Error(code),{code});};
function eventContext(){
 const file=process.env.GITHUB_EVENT_PATH;
 if(!file)fail('QFR_R2_REPORT_EVENT_MISSING');
 const event=JSON.parse(fs.readFileSync(file,'utf8'));
 const issue=event.issue;
 if(event.action!=='opened'||event.repository?.full_name!==CONTROL||
  event.repository?.private!==true||event.sender?.login!==OWNER||
  issue?.user?.login!==OWNER||issue?.title!==TITLE||
  !Number.isSafeInteger(issue?.number)||!issue.labels?.some(x=>x?.name===LABEL))
  fail('QFR_R2_REPORT_EVENT_INVALID');
 const request=JSON.parse(issue.body);
 const requestKeys=['schema','requestId','sourceRepository','sourceSha','expectedSourceSha256'];
 if(!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).length!==requestKeys.length||!requestKeys.every(k=>Object.hasOwn(request,k))||!/^qfr-r2-[a-z0-9-]{8,60}$/.test(request.requestId??'')||request?.schema!=='ZGMINI_QFR_R2_APPEND_ONCE_V1'||
  request?.sourceRepository!=='ansqhd5774-Choi/zgmini'||
  request?.sourceSha!=='05f71e125904e10d9e35663d56f108c1ff98f83b'||
  request?.expectedSourceSha256!=='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90')
  fail('QFR_R2_REPORT_REQUEST_PIN_INVALID');
 return {issue,request};
}
function resultPath(){
 const temp=process.env.RUNNER_TEMP,run=process.env.GITHUB_RUN_ID;
 if(!temp||!path.isAbsolute(temp)||!/^[0-9]{1,20}$/.test(run??''))fail('QFR_R2_RESULT_PATH_INVALID');
 return path.join(temp,'qfr-r2-'+run+'.json');
}
function format(value,issue,request,runId){
 const status=value?.status??'STATE_UNKNOWN';
 const code=safe(value?.code)?value.code:'QFR_R2_RESULT_UNVERIFIED';
 const lines=[
  '<!-- qfr-r2-b-result:'+issue.number+':'+runId+' -->',
  '## QFR R2 SQLite 단회 실행 결과',
  '',
  '- 요청: #'+issue.number+' ('+request.requestId+')',
  '- 결과: **'+status+' / '+code+'**',
  '- R1 원본 SHA-256: `'+request.expectedSourceSha256+'`',
  '- 관측 분기: '+(value?.observedThrough??'미확인'),
  '- SQLite Commit: '+(value?.sqliteCommitted??'UNKNOWN'),
  '- D1 쓰기: '+(Number.isSafeInteger(value?.d1Writes)?value.d1Writes:'미확인'),
  '- 점수 변경: '+(Number.isSafeInteger(value?.scoreWrites)?value.scoreWrites:'미확인'),
  '- Task 변경: '+(Number.isSafeInteger(value?.taskChanges)?value.taskChanges:'미확인'),
  '- 페이지 변경: '+(Number.isSafeInteger(value?.pageChanges)?value.pageChanges:'미확인')
 ];
 if(status==='PASS'){
  lines.push('- 기존 snapshot/chunk: '+value.priorSnapshots+'/'+value.priorChunks);
  lines.push('- 신규 chunk/snapshot: '+value.chunksInserted+'/'+value.snapshotsInserted);
  lines.push('- 저장본 검증: '+value.readback.observedThrough);
  lines.push('- 최신 마진: '+value.readback.marginPct+'%');
  lines.push('- 개정 직전 분기 마진: '+value.readback.previousQuarterMarginPct+'%');
  lines.push('- 분기 변화: '+value.readback.changePercentagePoints+'%p');
  lines.push('- 저장 snapshot 개수 재검증: '+value.readback.storedSnapshotsVerified);
 }else{
  lines.push('');
  lines.push('R2 실행 결과가 완전한 PASS가 아닙니다. 동일 효과를 재실행하지 않고 원본 실행 결과와 SQLite readback을 먼저 대조해야 합니다.');
 }
 return lines.join('\n');
}
export async function reportQfrR2Result({fetchImpl=fetch,env=process.env}={}){
 const {issue,request}=eventContext();
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||token.length<20)fail('QFR_R2_REPORT_TOKEN_MISSING');
 const runId=env.GITHUB_RUN_ID;
 if(!/^[0-9]{1,20}$/.test(runId??''))fail('QFR_R2_REPORT_RUN_ID_INVALID');
 let value;
 try{
  const file=resultPath(),stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>32768)
   fail('QFR_R2_RESULT_FILE_UNTRUSTED');
  value=JSON.parse(fs.readFileSync(file,'utf8'));
  if(value.schema!=='ZGMINI_QFR_R2_B_RESULT_V1'||value.issueNumber!==issue.number||
   value.requestId!==request.requestId)fail('QFR_R2_RESULT_BINDING_INVALID');
 }catch(error){
  value={status:'STATE_UNKNOWN',code:safe(error?.code)?error.code:'QFR_R2_RESULT_NOT_RECOVERED',
   sqliteCommitted:'UNKNOWN',d1Writes:0,scoreWrites:0,taskChanges:0,pageChanges:0};
 }
 const marker='<!-- qfr-r2-b-result:'+issue.number+':'+runId+' -->';
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,
  'x-github-api-version':'2022-11-28','content-type':'application/json'};
 const commentsResponse=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+issue.number+'/comments?per_page=100',{
  method:'GET',redirect:'error',headers});
 if(!commentsResponse.ok)fail('QFR_R2_REPORT_COMMENT_READ_FAILED');
 const comments=await commentsResponse.json();
 if(!Array.isArray(comments))fail('QFR_R2_REPORT_COMMENT_LIST_INVALID');
 if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker)))
  return {status:'ALREADY_REPORTED',issueNumber:issue.number,runId};
 const response=await fetchImpl('https://api.github.com/repos/'+CONTROL+'/issues/'+issue.number+'/comments',{
  method:'POST',redirect:'error',headers,body:JSON.stringify({body:format(value,issue,request,runId)})});
 if(!response.ok)fail('QFR_R2_REPORT_COMMENT_CREATE_FAILED');
 const created=await response.json();
 if(!Number.isSafeInteger(created?.id)||!created?.body?.includes(marker))
  fail('QFR_R2_REPORT_COMMENT_READBACK_FAILED');
 return {status:'REPORTED',issueNumber:issue.number,commentId:created.id,
  resultStatus:value.status,resultCode:value.code};
}
if(process.argv[1]&&new URL(import.meta.url).pathname.toLowerCase()===path.resolve(process.argv[1]).replace(/\\/g,'/').toLowerCase()){
 try{console.log(JSON.stringify(await reportQfrR2Result()));}
 catch(error){console.error(safe(error?.code)?error.code:'QFR_R2_REPORT_FAILED');process.exitCode=1;}
}
