// Delivery only: no engine, provider, installer, Task or operational DB calls.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {publicPcReportProjection} from '../controller/common.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control';
export const retainedPcApiRoute=route=>'repos/'+repository+(route?'/'+route:'');
const digest=b=>createHash('sha256').update(b).digest('hex');
const need=(x,code)=>{if(!x)throw Object.assign(Error(code),{code});};
export function prepareRetainedPcEvidence({issue,ledger}){
 need(issue?.user?.id===327938088&&issue.user.login==='ansqhd5774-Choi'&&issue.title==='pc-job'&&!issue.pull_request&&Number.isSafeInteger(issue.number)&&issue.number>0,'RETAINED_ISSUE_IDENTITY');
 const request=JSON.parse(issue.body),report=ledger?.report;
 need(request.schema==='ZGMINI_PC_JOB_V1'&&/^pc-[a-z0-9-]{5,77}$/.test(request.requestId??''),'RETAINED_REQUEST');
 need(ledger.payloadSha===digest(JSON.stringify(request))&&report?.schema==='ZGMINI_PC_RESULT_V1'&&
  report.requestId===request.requestId&&report.operation===request.operation&&report.requestedSourceSha===request.sourceSha&&
  report.sourceRepository===request.sourceRepository&&report.sourceBranch===request.sourceBranch&&
  /^run-[0-9]{1,20}-[0-9]{1,3}-seat-[1-6]$/.test(report.jobId??'')&&/^[a-f0-9]{40}$/.test(report.actualExecutionSha??'')&&
  report.operationalWrites===0&&report.providerCalls===0&&report.d1Writes===0,'RETAINED_REPORT_BINDING');
 const projected=publicPcReportProjection(report);
 const artifact={schema:'ZGMINI_RETAINED_PC_EVIDENCE_V1',issueNumber:issue.number,originalRequestId:request.requestId,
  originalJobId:report.jobId,executionReplayed:false,report:projected};
 const bytes=Buffer.from(JSON.stringify(artifact,null,2)+'\n');
 return {artifact,bytes,sha256:digest(bytes),file:'results/retained-pc-evidence-'+issue.number+'-'+digest(bytes)+'.json'};
}
export async function deliverRetainedPcEvidence(prepared,{api}){
 const {bytes,file,sha256}=prepared;
 need(Buffer.isBuffer(bytes)&&digest(bytes)===sha256&&file==='results/retained-pc-evidence-'+prepared.artifact.issueNumber+'-'+sha256+'.json','RETAINED_ARTIFACT_BINDING');
 const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
 let old;try{old=await api('contents/'+file);}catch(e){if(e.status!==404)throw e;}
 if(old)need(old.type==='file'&&old.sha===blob&&old.size===bytes.length,'RETAINED_RESULT_CONFLICT');
 else try{await api('contents/'+file,'PUT',{message:'report: recover retained evidence #'+prepared.artifact.issueNumber,content:bytes.toString('base64'),branch:'main'});}catch{/* Resolve one uncertain write by exact GET; never replay execution. */}
 const observed=await api('contents/'+file);
 need(observed?.type==='file'&&observed.sha===blob&&observed.size===bytes.length,'RETAINED_RESULT_READBACK');
 const body='<!-- zgmini-retained-evidence:'+prepared.artifact.issueNumber+':'+sha256+' -->\n기존 실행 결과의 기술 증거 보완 — 실행 재요청 아님'+
  '\n\n원본 실행: '+prepared.artifact.originalJobId+'\n결과: '+prepared.artifact.report.status+' / '+prepared.artifact.report.code+
  '\n반환 상태: '+(prepared.artifact.report.returnContract?.status??'UNVERIFIED')+
  '\n\n[원본 요청의 파일 상태·해시·Native AFTER 결과](https://github.com/'+repository+'/blob/main/'+file+')\nSHA256: '+sha256;
 const comments=[];
 for(let page=1;page<=10;page++){
  const rows=await api('issues/'+prepared.artifact.issueNumber+'/comments?per_page=100&page='+page);
  need(Array.isArray(rows),'RETAINED_COMMENTS');comments.push(...rows);
  if(rows.length<100)break;need(page<10,'RETAINED_COMMENTS_INCOMPLETE');
 }
 if(!comments.some(x=>x.user?.id===327938088&&x.body===body)){
  const created=await api('issues/'+prepared.artifact.issueNumber+'/comments','POST',{body});
  const read=await api('issues/comments/'+created.id);need(read?.user?.id===327938088&&read.body===body,'RETAINED_COMMENT_READBACK');
 }
 return {status:'DELIVERED',executionStatus:prepared.artifact.report.status,
  evidenceStatus:prepared.artifact.report.returnContract?.status??'INCOMPLETE',
  missingFields:prepared.artifact.report.returnContract?.missingFields??[],
  issueNumber:prepared.artifact.issueNumber,file,sha256,executionReplayed:false};
}
async function main(args){
 need(args.length===2&&args[0]==='--issue'&&/^[1-9][0-9]*$/.test(args[1]),'RETAINED_ARGS');
 const gh='C:/Program Files/GitHub CLI/gh.exe';
 const api=async(route,method='GET',body)=>{try{return JSON.parse(execFileSync(gh,['api',retainedPcApiRoute(route),'--method',method,...(body?['--input','-']:[])],{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,stdio:['pipe','pipe','pipe'],...(body?{input:JSON.stringify(body)}:{})}));}catch(e){if(/HTTP 404/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404,code:'RETAINED_METADATA_NOT_FOUND'});throw Object.assign(Error('RETAINED_DELIVERY_API'),{code:'RETAINED_DELIVERY_API'});}};
 const repo=await api('');need(repo.id===1442936296&&repo.owner?.id===327938088,'RETAINED_REPOSITORY');
 const user=JSON.parse(execFileSync(gh,['api','user'],{encoding:'utf8',windowsHide:true}));need(user.id===327938088&&user.login==='ansqhd5774-Choi','RETAINED_ACTOR');
 const issue=await api('issues/'+args[1]),request=JSON.parse(issue.body);
 need(/^pc-[a-z0-9-]{5,77}$/.test(request.requestId??''),'RETAINED_REQUEST');
 const file=path.join('E:/ZGmini/automation/pc-control/ledger',request.requestId+'.json'),st=fs.lstatSync(file);
 need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=32*1024*1024,'RETAINED_LEDGER_FILE');
 return deliverRetainedPcEvidence(prepareRetainedPcEvidence({issue,ledger:JSON.parse(fs.readFileSync(file))}),{api});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch(e){console.log(JSON.stringify({status:'DELIVERY_PENDING',code:e.code??'RETAINED_DELIVERY_FAILED',executionReplayed:false}));process.exitCode=1;}
}
