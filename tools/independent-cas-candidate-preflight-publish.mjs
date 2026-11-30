// Publishes exactly one read-only Candidate/Preflight receipt; never invokes a PC or Installer.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveCandidatePreflight} from './independent-cas-candidate-preflight-gate.mjs';
import {evaluateCandidatePreflight} from './independent-cas-candidate-preflight.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',ISSUE=4751,TOKEN=process.env.GITHUB_TOKEN;
const fail=c=>{throw Object.assign(Error(c),{code:c});};
async function api(p,method='GET',body){
 const r=await fetch('https://api.github.com/repos/'+REPO+'/'+p,{method,headers:{authorization:'Bearer '+TOKEN,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28',...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 if(!r.ok)fail('PREFLIGHT_RECEIPT_API_'+r.status);return r.status===204?null:r.json();
}
async function allComments(){
 const out=[];let page=1;
 for(;page<=10;page++){const b=await api('issues/'+ISSUE+'/comments?per_page=100&page='+page);out.push(...b);if(b.length<100)break;}
 if(page>10)fail('PREFLIGHT_RECEIPT_COMMENT_PAGE_LIMIT');return out;
}
async function main(){
 if(!TOKEN||process.env.GITHUB_EVENT_NAME!=='workflow_run'||process.env.GITHUB_EVENT_ACTION!=='completed'||
  process.env.GITHUB_REPOSITORY!==REPO||process.env.GITHUB_REF!=='refs/heads/main')fail('PREFLIGHT_RECEIPT_CONTEXT_DENIED');
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 let comments=await allComments(),decision=resolveCandidatePreflight({event,comments});
 const candidateId=process.env.CANDIDATE_ID??decision.candidateId;
 if(!/^[a-f0-9]{64}$/.test(candidateId??''))fail('PREFLIGHT_RECEIPT_CANDIDATE_ID_INVALID');
 const marker='<!-- independent-cas-candidate-preflight:'+candidateId+' -->';
 if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker))){
  console.log(JSON.stringify({status:'ALREADY_PUBLISHED',candidateId}));return;
 }
 let wrapper;
 const jobResult=process.env.PREFLIGHT_JOB_RESULT??'unknown';
 const encoded=process.env.PREFLIGHT_JSON_BASE64??'';
 if(jobResult==='success'&&encoded&&decision.eligible&&decision.candidateId===candidateId){
  if(encoded.length>90000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))fail('PREFLIGHT_RECEIPT_BASE64_INVALID');
  const bytes=Buffer.from(encoded,'base64');if(bytes.toString('base64')!==encoded||bytes.length>65536)fail('PREFLIGHT_RECEIPT_BASE64_INVALID');
  const receipt=JSON.parse(bytes.toString('utf8'));
  const now=new Date().toISOString();
  const admitted=evaluateCandidatePreflight({candidate:decision.candidate,preflightReceipt:receipt,
   preflightReceiptCreatedAt:now,approvalComment:decision.approvalComment,now:Date.now()});
  if(admitted.status!=='POLICY_ADMITTED')fail('PREFLIGHT_RECEIPT_POLICY_'+admitted.status);
  wrapper={candidateId,preflightReceipt:receipt};
 }else{
  wrapper={candidateId,preflightReceipt:{schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
   requestId:decision.requestId??null,issueNumber:ISSUE,status:'UNKNOWN',
   code:jobResult==='cancelled'?'PREFLIGHT_RUN_CANCELLED':'PREFLIGHT_RESULT_UNCONFIRMED',
   retryAuthorized:false,executionAuthorized:false,installationAuthorized:false}};
 }
 const body=[marker,'Independent operational 16-module Candidate preflight — '+(wrapper.preflightReceipt.status==='PASS'?'READ ONLY PASS':'UNKNOWN'),
  'This receipt is evidence only. It does not approve or execute an installation.',
  JSON.stringify(wrapper,null,2)].join(String.fromCharCode(10));
 const response=await fetch('https://api.github.com/repos/'+REPO+'/issues/'+ISSUE+'/comments',{
  method:'POST',headers:{authorization:'Bearer '+TOKEN,accept:'application/vnd.github+json',
   'x-github-api-version':'2022-11-28','content-type':'application/json'},body:JSON.stringify({body})
 });
 if(!response.ok){
  comments=await allComments();
  if(comments.some(x=>typeof x.body==='string'&&x.body.includes(marker))){
   console.log(JSON.stringify({status:'RECONCILED',candidateId}));return;
  }
  fail('PREFLIGHT_RECEIPT_DELIVERY_UNCONFIRMED');
 }
 const posted=await response.json();
 console.log(JSON.stringify({status:wrapper.preflightReceipt.status==='PASS'?'RECEIPT_POSTED':'UNKNOWN_RECEIPT_POSTED',
  candidateId,commentId:posted.id}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(error=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(error.code??'')?error.code:'PREFLIGHT_RECEIPT_PUBLISH_FAILED'}));process.exitCode=1;});
