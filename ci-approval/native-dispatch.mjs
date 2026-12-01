// A/Writer B CI-native wake-up transport. This is NOT an approval source,
// receiver authorization, PC runner or owner-impersonation mechanism.
// GITHUB_TOKEN-created Issues do not start an issues-triggered workflow;
// a pinned, independently installed receiver may instead be called with
// workflow_dispatch. The receiver MUST revalidate approval, CI provenance,
// local installed policy, effect claim and current runtime preimage.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {nativeVisibilityMatches} from './native-visibility.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control', REPO_ID=1442936296;
const RECEIVERS=Object.freeze({
 A_READONLY:'.github/workflows/ci-approved-a-once.yml',
 B_WRITER_SOURCE:'.github/workflows/ci-approved-writer-b-once.yml'
});
const hex=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
const id=n=>Number.isSafeInteger(n)&&n>0;
const hash=b=>createHash('sha256').update(b).digest('hex');
const blobHash=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const denied=(state,code,extra={})=>Object.freeze({state,code,dispatched:false,executed:false,...extra});

/**
 * Transport only. policy MUST come from a trusted, independently installed
 * per-effect source (never PR contents or the triggered event). A successful
 * dispatch is not an approval or evidence of PC execution.
 *
 * Ports require independently authenticated REST reads, an installed receiver
 * readback, and an exclusive durable effect receipt store. No blind retries.
 */
export async function dispatchApprovedCiEffect({policy,requestBytes,ports}={}){
 if(!policy||policy.enabled!==true)return denied('DISABLED','CI_NATIVE_DISPATCH_POLICY_DISABLED');
 const effect=policy.effect,receiver=RECEIVERS[effect];
 const eventBound=policy.sourceRunMode==='EVENT_COMPLETION_V1';
 if((policy.sourceRunMode!==undefined&&!eventBound)||
    !receiver||policy.schema!=='ZGMINI_CI_NATIVE_DISPATCH_V1'||
   policy.receiverWorkflowPath!==receiver||!hex(policy.receiverWorkflowBlobSha,40)||
   !id(policy.sourceRunId)||!id(policy.sourceAttempt)||!id(policy.sourceWorkflowId)||
   !hex(policy.sourceHeadSha,40)||!hex(policy.sourceWorkflowBlobSha,40)||
   !hex(policy.businessApprovalSha256,64)||
   !hex(policy.approvedRequestSha256,64)||!hex(policy.policyRevision,40)||
   typeof policy.sourceWorkflowPath!=='string'||
   !/^\.github\/workflows\/[a-z0-9-]+\.yml$/.test(policy.sourceWorkflowPath)||
   !Buffer.isBuffer(requestBytes)||!requestBytes.length||requestBytes.length>32768||
   hash(requestBytes)!==policy.approvedRequestSha256)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_SCOPE_UNVERIFIED');
 const methods=['readSourceRun','readSourceWorkflow','readReceiverWorkflow','readInstalledReceiver','loadReceipt','saveReceipt','dispatchWorkflow'];
 if(!ports||methods.some(k=>typeof ports[k]!=='function'))
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_PORT_UNAVAILABLE');
 // An approval effect stays the same across policy or receiver revisions.
 // Excluding those transport versions from the claim key prevents reposts.
 const key=hash(JSON.stringify([effect,policy.businessApprovalSha256,
   policy.approvedRequestSha256]));
 let run,sourceFile,receiverFile,installed;
 try{
  [run,sourceFile,receiverFile,installed]=await Promise.all([
   ports.readSourceRun(policy.sourceRunId,policy.sourceAttempt),
   ports.readSourceWorkflow(policy.sourceWorkflowPath,policy.sourceHeadSha),
   ports.readReceiverWorkflow(receiver,'main'),ports.readInstalledReceiver(effect)
  ]);
 }catch{return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_READ_UNVERIFIED',{effectKey:key});}
 if(run?.id!==policy.sourceRunId||run.run_attempt!==policy.sourceAttempt||
   run.workflow_id!==policy.sourceWorkflowId||run.path!==policy.sourceWorkflowPath||
   run.head_sha!==policy.sourceHeadSha||run.status!=='completed'||run.conclusion!=='success'||
   run.event!=='pull_request'||run.repository?.id!==REPO_ID||
   run.repository.full_name!==REPO||
   run.repository.owner?.id!==327938088||
   run.repository.owner?.login!=='ansqhd5774-Choi'||
   !nativeVisibilityMatches(policy,effect,run.repository.private)||
   run.head_repository?.id!==REPO_ID||
   run.head_repository?.full_name!==REPO||
   run.head_repository?.private!==run.repository.private||
   run.head_repository?.owner?.id!==327938088||
   run.head_repository?.owner?.login!=='ansqhd5774-Choi'||
   typeof run.head_branch!=='string'||run.head_branch.trim().length===0)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_RUN_UNVERIFIED',{effectKey:key});
 // A successful run ID alone does not prove that it executed the pinned
 // review policy. Verify the exact Git blob at that historical revision.
 if(sourceFile?.type!=='file'||sourceFile.path!==policy.sourceWorkflowPath||
   sourceFile.encoding!=='base64'||sourceFile.sha!==policy.sourceWorkflowBlobSha||
   typeof sourceFile.content!=='string'||sourceFile.content.length>131072)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_SOURCE_PIN_UNVERIFIED',{effectKey:key});
 const sourceBytes=Buffer.from(sourceFile.content,'base64');
 if(!sourceBytes.length||sourceBytes.length>65536||
   blobHash(sourceBytes)!==policy.sourceWorkflowBlobSha)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_SOURCE_BYTES_UNVERIFIED',{effectKey:key});
 if(receiverFile?.type!=='file'||receiverFile.path!==receiver||
   receiverFile.encoding!=='base64'||receiverFile.sha!==policy.receiverWorkflowBlobSha||
   typeof receiverFile.content!=='string'||receiverFile.content.length>131072)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_RECEIVER_PIN_UNVERIFIED',{effectKey:key});
 const receiverBytes=Buffer.from(receiverFile.content,'base64');
 if(!receiverBytes.length||receiverBytes.length>65536||
   blobHash(receiverBytes)!==policy.receiverWorkflowBlobSha)
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_RECEIVER_BYTES_UNVERIFIED',{effectKey:key});
 // A caller-supplied policy cannot independently prove a business grant.
 // Compare *all* material authority fields with the installed trusted scope.
 // A changed approval hash or source run must never mint a new effect claim.
 // The complete installed policy is the authority, including execution
 // enable flags and adapter/Controller SHA pins. Comparing only transport
 // fields would let a modified local scope silently elevate its effect.
 // For an event-bound policy, remove ONLY the authenticated runtime Run ID:
 // it is deliberately absent from the independently installed B proof.
 const authorizedPolicy={...policy};
 if(eventBound)delete authorizedPolicy.sourceRunId;
 if(installed?.enabled!==true||
    (eventBound&&policy.sourceAttempt!==1)||
    !isDeepStrictEqual(installed,authorizedPolicy))
  return denied('EVIDENCE_MISSING','CI_NATIVE_DISPATCH_RECEIVER_NOT_ATTESTED',{effectKey:key});
 let prior;
 try{prior=await ports.loadReceipt(key);}catch{return denied('STATE_UNKNOWN','CI_NATIVE_DISPATCH_RECEIPT_READ_UNKNOWN',{effectKey:key});}
 if(prior!==null&&prior!==undefined){
  // Even a pending/unknown previous POST consumes the effect until a separate
  // verified reconciliation. Never issue a second dispatch from this function.
  return denied('STATE_UNKNOWN','CI_NATIVE_DISPATCH_PRIOR_EFFECT_NO_REPOST',{effectKey:key});
 }
 const inputs=Object.freeze({effect,source_run_id:String(policy.sourceRunId),
   source_attempt:String(policy.sourceAttempt),approval_sha256:policy.businessApprovalSha256,
   request_sha256:policy.approvedRequestSha256,effect_key:key});
 const record={schema:'ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1',phase:'CREATING',
   effect,effectKey:key,receiver,ref:'main',inputs,downstreamRunId:null};
 try{await ports.saveReceipt(key,record,{exclusive:true});}
 catch{return denied('STATE_UNKNOWN','CI_NATIVE_DISPATCH_RECEIPT_CLAIM_UNKNOWN',{effectKey:key});}
 let downstreamRunId=null;
 try{
  const accepted=await ports.dispatchWorkflow(receiver,{ref:'main',inputs});
  if(accepted?.status===200){
   // GitHub API 2026-03-10 returns exact downstream Run details. This
   // identifies the run to read back, but is not evidence of execution.
   const n=accepted.workflow_run_id;
   if(!id(n)||accepted.run_url!=='https://api.github.com/repos/'+REPO+'/actions/runs/'+n||
      accepted.html_url!=='https://github.com/'+REPO+'/actions/runs/'+n)
    throw Error('CI_NATIVE_DISPATCH_RESPONSE_UNVERIFIED');
   downstreamRunId=n;
  }else if(accepted?.status!==204)throw Error('CI_NATIVE_DISPATCH_RESPONSE_UNVERIFIED');
 }catch{
  try{await ports.saveReceipt(key,{...record,phase:'DISPATCH_OUTCOME_UNKNOWN'});}catch{}
  return denied('STATE_UNKNOWN','CI_NATIVE_DISPATCH_POST_OUTCOME_UNKNOWN',{effectKey:key});
 }
 try{await ports.saveReceipt(key,{...record,phase:'DISPATCH_ACCEPTED_NOT_EXECUTED',downstreamRunId});}catch{
  return denied('STATE_UNKNOWN','CI_NATIVE_DISPATCH_RECEIPT_WRITE_UNKNOWN',{effectKey:key});
 }
 // A 204 response has no Run ID; a validated 200 response may include one.
 // Neither establishes the receiver job's result or PC execution.
 return Object.freeze({state:'DISPATCH_ACCEPTED_NOT_EXECUTED',code:'CI_NATIVE_DISPATCH_WAKEUP_ONLY',
  dispatched:true,executed:false,effectKey:key,downstreamRunId});
}


// Durable per-effect claim store for A and Writer B only. The existing
// Controller B receipt schema/store remains untouched. Caller supplies an
// already provisioned trusted directory; no automatic creation or cleanup.
export function createCiNativeReceiptStore(root,{volatileRoots=[]}={}){
 if(typeof root!=='string'||!path.isAbsolute(root)||root.includes('\0')||
   !Array.isArray(volatileRoots))throw Error('CI_NATIVE_RECEIPT_ROOT_INVALID');
 const normalized=path.resolve(root);
 const within=(parent,child)=>{
  const rel=path.relative(path.resolve(parent),child);
  return rel===''||(rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel));
 };
 if(volatileRoots.some(p=>typeof p==='string'&&path.isAbsolute(p)&&within(p,normalized)))
  throw Error('CI_NATIVE_RECEIPT_ROOT_VOLATILE');
 const comparable=p=>process.platform==='win32'?path.normalize(p).toLowerCase():path.normalize(p);
 const verify=()=>{
  for(let cur=normalized;;){
   const stat=fs.lstatSync(cur);
   if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('CI_NATIVE_RECEIPT_ROOT_UNVERIFIED');
   const parent=path.dirname(cur);if(parent===cur)break;cur=parent;
  }
  const resolved=fs.realpathSync(normalized);
  if(comparable(resolved)!==comparable(normalized))throw Error('CI_NATIVE_RECEIPT_ROOT_UNVERIFIED');
  return resolved;
 };
 const canonical=verify();
 const fileFor=key=>{
  if(!hex(key,64))throw Error('CI_NATIVE_RECEIPT_KEY_INVALID');
  if(verify()!==canonical)throw Error('CI_NATIVE_RECEIPT_ROOT_DRIFT');
  return path.join(canonical,'native-'+key+'.json');
 };
 const shape=(r,key)=>{
  if(r?.schema!=='ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1'||r.effectKey!==key||
    !Object.hasOwn(RECEIVERS,r.effect)||r.receiver!==RECEIVERS[r.effect]||
    r.ref!=='main'||
    !['CREATING','DISPATCH_OUTCOME_UNKNOWN','DISPATCH_ACCEPTED_NOT_EXECUTED'].includes(r.phase)||
    !(r.downstreamRunId===null||id(r.downstreamRunId))||
    (r.phase!=='DISPATCH_ACCEPTED_NOT_EXECUTED'&&r.downstreamRunId!==null)||
    r.inputs?.effect!==r.effect||r.inputs?.effect_key!==key||
    !hex(r.inputs?.approval_sha256,64)||!hex(r.inputs?.request_sha256,64)||
    !/^[1-9]\d*$/.test(r.inputs?.source_run_id??'')||
    !/^[1-9]\d*$/.test(r.inputs?.source_attempt??''))
   throw Error('CI_NATIVE_RECEIPT_FORMAT_UNVERIFIED');
  return r;
 };
 const loadReceipt=key=>{
  const file=fileFor(key);let st;
  try{st=fs.lstatSync(file)}catch(e){if(e.code==='ENOENT')return null;throw e;}
  if(!st.isFile()||st.isSymbolicLink()||st.size<=0||st.size>65536)
   throw Error('CI_NATIVE_RECEIPT_FORMAT_UNVERIFIED');
  let r;try{r=JSON.parse(fs.readFileSync(file,'utf8'))}catch{throw Error('CI_NATIVE_RECEIPT_FORMAT_UNVERIFIED')}
  return shape(r,key);
 };
 const saveReceipt=(key,receipt,{exclusive=false}={})=>{
  const file=fileFor(key),r=shape(receipt,key);
  const data=JSON.stringify(r)+'\n';
  if(Buffer.byteLength(data)>65536)throw Error('CI_NATIVE_RECEIPT_FORMAT_UNVERIFIED');
  if(!exclusive){
   const previous=loadReceipt(key);
   if(!previous||previous.phase!=='CREATING'||r.phase==='CREATING'||
      previous.effect!==r.effect||previous.receiver!==r.receiver||
      JSON.stringify(previous.inputs)!==JSON.stringify(r.inputs))
    throw Error('CI_NATIVE_RECEIPT_IDENTITY_DRIFT');
  }
  const dest=exclusive?file:file+'.'+process.pid+'.tmp';
  const fd=fs.openSync(dest,'wx',0o600);
  try{fs.writeFileSync(fd,data,'utf8');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  if(!exclusive)fs.renameSync(dest,file);
 };
 return Object.freeze({loadReceipt,saveReceipt});
}
