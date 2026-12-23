// Hosted-only candidate preparation. Never emits candidate bytes or grants authority.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const owner='ansqhd5774-Choi',repo=owner+'/zgmini-pc-control';
const title='pc-independent-cas-approval-candidate';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const hex=/^[a-f0-9]{64}$/;
const sha=/^[a-f0-9]{40}$/;
const hash=b=>createHash('sha256').update(b).digest('hex');
const deny=()=>{throw Error('CANDIDATE_BLOCKED');};
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
export function validateCandidateEvent(e,env){
 const i=e?.issue,own=u=>u?.id===327938088&&u.login===owner;
 if(e?.action!=='opened'||e.repository?.full_name!==repo||e.repository?.id!==1442936296||e.repository?.private!==false||e.repository?.owner?.id!==327938088||!own(e.sender)||!own(i?.user)||i?.title!==title||i.pull_request!=null||!i.labels?.some(x=>x.name==='pc-maintenance')||env.GITHUB_ACTOR!==owner||env.GITHUB_ACTOR_ID!=='327938088'||env.GITHUB_RUN_ATTEMPT!=='1'||env.GITHUB_REF!=='refs/heads/main'||typeof i.body!=='string'||i.body.length>4096)deny();
 const q=JSON.parse(i.body);
 if(!exact(q,['schema','requestId','preflightRequestId','issueNumber','commentId','runId','receiptSha256','sourceSha','expectedManifestSha256'])||q.schema!=='ZGMINI_HOSTED_APPROVAL_CANDIDATE_V1'||!uuid.test(q.requestId)||!uuid.test(q.preflightRequestId)||q.requestId===q.preflightRequestId||![q.issueNumber,q.commentId,q.runId].every(n=>Number.isSafeInteger(n)&&n>0)||!hex.test(q.receiptSha256)||!sha.test(q.sourceSha)||!hex.test(q.expectedManifestSha256))deny();
 return q;
}
export function publicCandidateResult(out,q){
 if(!exact(out,['status','receiptAuthenticated','commentId','runId','receiptSha256','requestId','sourceSha','manifestSha256','candidateBase64','executionAuthorized','installationAuthorized'])||out.status!=='CANDIDATE_PREPARED'||out.receiptAuthenticated!==true||out.commentId!==q.commentId||out.runId!==q.runId||out.receiptSha256!==q.receiptSha256||out.requestId!==q.requestId||out.sourceSha!==q.sourceSha||out.manifestSha256!==q.expectedManifestSha256||out.executionAuthorized!==false||out.installationAuthorized!==false||typeof out.candidateBase64!=='string'||out.candidateBase64.length>100000)deny();
 const bytes=Buffer.from(out.candidateBase64,'base64');
 if(bytes.toString('base64')!==out.candidateBase64||hash(bytes)!==out.manifestSha256)deny();
 const c=JSON.parse(bytes.toString('utf8'));
 if(c.requestId!==q.requestId||c.sourceSha!==q.sourceSha)deny();
 return {status:out.status,receiptAuthenticated:true,commentId:q.commentId,runId:q.runId,receiptSha256:q.receiptSha256,requestId:q.requestId,sourceSha:q.sourceSha,manifestSha256:out.manifestSha256,executionAuthorized:false,installationAuthorized:false};
}
export function buildCandidateInput(p,old,q){
 if(p.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2'||p.status!=='PASS'||p.sourceSha!==q.sourceSha||p.requestId!==q.preflightRequestId||p.issueNumber!==q.issueNumber||p.executionAuthorized!==false||p.installationAuthorized!==false)deny();
 const pins=old.approvedTaskPreimages,t=pins?.['ZGMINI-PC-Local-Core'];
 if(old.mode!=='REFRESH_19_TO_19_CAS'||!exact(pins,['ZGMINI-PC-Local-Core'])||!exact(t,['historicalSha256','currentSha256'])||!hex.test(t.historicalSha256)||!hex.test(t.currentSha256))deny();
 return {schema:old.schema,scope:old.scope,mode:p.mode,requestId:q.requestId,sourceSha:p.sourceSha,expectedRunnerName:p.runnerName,preimageManifestSha256:p.preimageManifestSha256,preimageSourceSha256:p.preimageSourceSha256,receiptPathAclSha256:p.receiptPathAclSha256,preimageBundleManifestSha256:p.preimageBundleManifestSha256,externalRuntimeManifestPins:p.externalRuntimeManifestPins,independentControllerPolicy:old.independentControllerPolicy,approvedTaskPreimages:pins,preimageBundleFiles:p.preimageBundleFiles,files:{...p.sourceFileHashes},sharedOpsAuthPreimageFiles:{...p.sharedOpsAuthPreimageFiles}};
}
function main(){
 const q=validateCandidateEvent(JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),process.env);
 const run=(cmd,args,opts={})=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,maxBuffer:2000000,...opts});
 const comment=JSON.parse(run('gh',['api','repos/'+repo+'/issues/comments/'+q.commentId]));
 if(typeof comment.body!=='string'||hash(comment.body)!==q.receiptSha256)deny();
 const blocks=comment.body.match(/\x60\x60\x60json\n([\s\S]*?)\n\x60\x60\x60/g);
 if(blocks?.length!==1)deny();
 const p=JSON.parse(blocks[0].slice(8,-4));
 const old=JSON.parse(run('git',['show',q.sourceSha+':approvals/independent-cas-activations/71380000-0000-4000-8000-202612130001.json']));
 const taskApproval=JSON.parse(run('git',['show',q.sourceSha+':approvals/independent-cas-task-preimages/8503-20261224.json']));
 if(taskApproval.mode!==old.mode)deny();
 const input=buildCandidateInput(p,{...old,approvedTaskPreimages:taskApproval.approvedTaskPreimages},q);
 const dir=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP,'candidate-'));
 try{
  const file=path.join(dir,'input.json');
  fs.writeFileSync(file,JSON.stringify(input,null,2)+'\n',{flag:'wx',mode:0o600});
  const raw=run(process.execPath,['tools/independent-cas-refresh-preflight-report.mjs','--prepare-authenticated-approval-candidate',file,q.preflightRequestId,String(q.issueNumber),String(q.commentId),String(q.runId),q.receiptSha256]);
  console.log(JSON.stringify(publicCandidateResult(JSON.parse(raw),q)));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{main();}catch{console.log('{"status":"BLOCKED","code":"CANDIDATE_BLOCKED","executionAuthorized":false,"installationAuthorized":false}');process.exitCode=1;}
}
