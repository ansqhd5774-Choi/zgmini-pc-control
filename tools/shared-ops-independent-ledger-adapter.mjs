// Read-only historical Owner B evidence adapter. Never starts, repairs, publishes or replays an installation.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {verifyMaintenanceOriginalPostcheck,summarizeMaintenancePublicPostcheckLedger} from './maintenance-contract.mjs';
import {verifyIndependentLedger} from './shared-ops-independent-ledger-auth.mjs';

const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);

// Source: merged reviewed #4322, not today's mutable main. Effect: approved #4321.
export const HISTORICAL_4330_PIN=Object.freeze({
 issueNumber:4330,
 requestId:'pc-update-85808c18-7e84-4483-aff8-ad38ff8e5dd3',
 targetSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
 sourceRevision:'991884dc12f96ed6e6bbf737539608d9ed0f87e4',
 sourceBlobSha:'02ed11d820aa22f700250df529ecb19348d4e6dc',
 sourcePath:'tools/controller-s6-4069-public-b-operator-once.mjs',
 journalPath:'E:/ZGmini/automation/pc-maintenance/operator-public-b-66b8a66c6112441576917e0ac9fbe4d39cbd5eea.json'
});

function readExact(io,absolutePath){
 const before=io.lstatSync(absolutePath);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size<1||before.size>262144)return null;
 const real=io.realpathSync(absolutePath);
 if(path.win32.normalize(real).toLowerCase()!==path.win32.normalize(absolutePath).toLowerCase())return null;
 const bytes=io.readFileSync(absolutePath);
 const after=io.lstatSync(absolutePath);
 if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||
  after.size!==before.size||after.mtimeMs!==before.mtimeMs||
  after.ino!==before.ino||after.dev!==before.dev||!after.isFile()||after.isSymbolicLink())return null;
 return bytes;
}

// The observation MUST be independently authenticated by the existing trusted
// operational reader. A raw GitHub comment or self-asserted status is not proof.
// Caller may inject io for isolated tests; the production default is native fs.
export function collectHistoricalIndependentLedger({
 pin=HISTORICAL_4330_PIN,io=fs,issue,manifestBytes,executionBytes,executionSha256,
 sourceBytes,sourceRevision,operatorReceipt,postcheck,recoveryBeforeBytes,recoveryBeforeSha256
}={}){
 try{
  if(!Number.isSafeInteger(pin?.issueNumber)||!sha(pin.targetSha)||
   !sha(pin.sourceRevision)||!sha(pin.sourceBlobSha)||
   typeof pin.requestId!=='string'||typeof pin.sourcePath!=='string'||
   typeof pin.journalPath!=='string'||!path.win32.isAbsolute(pin.journalPath)||
   issue?.number!==pin.issueNumber||typeof issue.body!=='string')return null;
  const request=JSON.parse(issue.body);
  if(request.requestId!==pin.requestId||request.targetControllerSha!==pin.targetSha||
   !Buffer.isBuffer(sourceBytes)||sourceBytes.length<1||sourceBytes.length>3000000||
   sourceRevision!==pin.sourceRevision||blob(sourceBytes)!==pin.sourceBlobSha||
   operatorReceipt?.authenticated!==true||operatorReceipt.source!=='AUTHENTICATED_LOCAL_LEDGER'||
   operatorReceipt.path!==pin.journalPath||operatorReceipt.issueNumber!==pin.issueNumber||
   operatorReceipt.requestId!==pin.requestId||operatorReceipt.sourceRevision!==pin.sourceRevision||
   !hash(operatorReceipt.sha256)||!Number.isFinite(Date.parse(operatorReceipt.observedAt)))return null;
  const operatorBytes=readExact(io,pin.journalPath);
  if(!operatorBytes||digest(operatorBytes)!==operatorReceipt.sha256)return null;
  // Validate the historical result and previously authenticated postcheck; it
  // deliberately returns historicalOnly and publicationAllowed=false.
  const result=verifyIndependentLedger({
   issue,manifestBytes,executionBytes,executionSha256,operatorBytes,
   operatorSha256:operatorReceipt.sha256,recoveryBeforeBytes,recoveryBeforeSha256,
   postcheck,source:{authenticated:true,revision:pin.sourceRevision,sha256:digest(sourceBytes),
    requestId:pin.requestId,targetSha:pin.targetSha,route:'INDEPENDENT_B'}
  });
  if(!result||result.route!=='INDEPENDENT_B'||result.targetSha!==pin.targetSha||
   result.publicationAllowed!==false||result.historicalOnly!==true)return null;
  return {...result,operatorJournalSha256:operatorReceipt.sha256,
   sourceRevision:pin.sourceRevision,sourceBlobSha:pin.sourceBlobSha};
 }catch{return null;}
}

 // Fixed historical observation; raw bytes remain inside the trusted local reader.
export function observeHistorical4330({io=fs}={}){
 const pin=HISTORICAL_4330_PIN;
 const executionPath='E:/ZGmini/automation/pc-maintenance/ledger/'+pin.requestId+'.json';
 try{
  const operatorBytes=readExact(io,pin.journalPath),executionBytes=readExact(io,executionPath);
  if(!operatorBytes||!executionBytes)return null;
  const o=JSON.parse(operatorBytes),e=JSON.parse(executionBytes);
  if(o.schema!=='ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1'||o.phase!=='FINAL_RESULT'||o.status!=='PASS'||
   e.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||e.phase!=='PASS'||e.status!=='PASS'||
   [o,e].some(v=>v.requestId!==pin.requestId||v.issueNumber!==pin.issueNumber||v.targetSha!==pin.targetSha||v.actualInstalledSha!==pin.targetSha))return null;
  return {schema:'ZGMINI_HISTORICAL_OWNER_LEDGER_OBSERVATION_V1',requestId:pin.requestId,
   issueNumber:pin.issueNumber,targetSha:pin.targetSha,operatorSha256:digest(operatorBytes),
   executionSha256:digest(executionBytes),observationOnly:true,installationAuthorized:false,
   publicationAllowed:false};
 }catch{return null;}
}

 // Trusted reader inputs only; no raw ledger is returned or published.
export function authenticateHistorical4331({ledgerBytes,ledgerSha256,publicReportBytes,issue,run,jobs}={}){
 try{
  const p=HISTORICAL_4330_PIN;
  if(!Buffer.isBuffer(ledgerBytes)||ledgerBytes.length<1||ledgerBytes.length>262144||
   !hash(ledgerSha256)||digest(ledgerBytes)!==ledgerSha256||
   !Buffer.isBuffer(publicReportBytes)||publicReportBytes.length>262144||
   blob(publicReportBytes)!=='127b2187500cbdeb5b286ac9c5c5e0ddbb776f80'||
   issue?.number!==4331||run?.id!==46092550651||run.conclusion!=='success')return null;
  const ledger=JSON.parse(ledgerBytes),publicReport=JSON.parse(publicReportBytes);
  const input={ledger,issue,run,jobs,requestId:p.requestId,issueNumber:4331,
   operation:'core-status',sourceBranch:'main',sourceSha:'0d7b5bbc82d50b3d9097318d0b016981ac29b006',controllerSha:p.targetSha};
  const proof=verifyMaintenanceOriginalPostcheck(input);
  if(proof.status!=='LOCAL_RESULT_MATCHED'||proof.postSourceVerified!==true||proof.seat!==2||proof.attempt!==1)return null;
  const receipt=summarizeMaintenancePublicPostcheckLedger({...input,issueBody:issue.body,
   publicReport,runId:proof.runId,attempt:proof.attempt,seat:proof.seat});
  if(receipt.code!=='POSTCHECK_PUBLIC_LEDGER_AND_SAFE_RECEIPT_VERIFIED'||receipt.postSourceVerified!==true||receipt.actualExecutionSha!==p.targetSha)return null;
  return Object.freeze({authenticated:true,status:'PASS',operation:'core-status',
   requestId:p.requestId+'-postcheck',actualExecutionSha:p.targetSha,issueNumber:4331});
 }catch{return null;}
}

 // Called only with independently obtained GitHub evidence and trusted local
 // observation hashes. Never promotes an orphan to complete inventory.
export function collectAuthenticatedHistorical4330({io=fs,postcheckEvidence,observation,...evidence}={}){
 try{
  const p=HISTORICAL_4330_PIN;
  const current=observeHistorical4330({io});
  if(!current||observation?.operatorSha256!==current.operatorSha256||
   observation?.executionSha256!==current.executionSha256)return null;
  const ledgerBytes=readExact(io,'E:/ZGmini/automation/pc-control/ledger/'+p.requestId+'-postcheck.json');
  if(!ledgerBytes||ledgerBytes.length>131072)return null;
  const postcheck=authenticateHistorical4331({...postcheckEvidence,ledgerBytes});
  if(!postcheck)return null;
  const executionBytes=readExact(io,'E:/ZGmini/automation/pc-maintenance/ledger/'+p.requestId+'.json');
  if(!executionBytes||digest(executionBytes)!==current.executionSha256||
   evidence.operatorReceipt?.sha256!==current.operatorSha256)return null;
  return collectHistoricalIndependentLedger({...evidence,pin:p,io,executionBytes,
   executionSha256:current.executionSha256,postcheck});
 }catch{return null;}
}


// Fixed GitHub evidence source for #4330/#4331. All repository reads use the
// existing authenticated Reader; no credentials, mutable latest-run selection,
// installation actions or publication authority are introduced here.
// The caller must supply an independently authenticated local postcheck digest.
// A public SUMMARY_ONLY receipt is never sufficient to authenticate that ledger.
export function createHistorical4330EvidenceProvider({reader}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')
  throw Error('HISTORICAL_4330_READER_POLICY');
 const repository='ansqhd5774-Choi/zgmini-pc-control';
 const runId=46092550651;
 const publicReceiptBlob='127b2187500cbdeb5b286ac9c5c5e0ddbb776f80';
 return async function collectFixedHistorical4330({
  snapshot,io=fs,observation,operatorReceipt,postcheckLedgerSha256
 }={}){
  try{
   const pin=HISTORICAL_4330_PIN;
   if(!sha(snapshot?.[repository])||!hash(postcheckLedgerSha256))return null;
   const sourceSnapshot={[repository]:pin.sourceRevision};
   const [requestResult,postcheckResult,runResult,jobsResult,source,manifest,receipt]=await Promise.all([
    reader.get(repository,'issues/'+pin.issueNumber),
    reader.get(repository,'issues/4331'),
    reader.get(repository,'actions/runs/'+runId),
    reader.get(repository,'actions/runs/'+runId+'/jobs',{per_page:100,page:1}),
    reader.snapshotFile(sourceSnapshot,repository,pin.sourcePath),
    reader.snapshotFile(snapshot,repository,'approvals/controller-updates/'+pin.targetSha+'.json'),
    reader.snapshotFile(snapshot,repository,'results/'+runId+'-1-seat-2.json')
   ]);
   const issue=requestResult?.data,postIssue=postcheckResult?.data;
   const run=runResult?.data,jobs=jobsResult?.data;
   if(issue?.number!==pin.issueNumber||postIssue?.number!==4331||
    run?.id!==runId||run.run_attempt!==1||run.status!=='completed'||
    run.conclusion!=='success'||run.repository?.id!==1442936296||
    run.actor?.id!==327938088||
    !Array.isArray(jobs?.jobs)||!Number.isSafeInteger(jobs.total_count)||
    jobs.total_count<1||jobs.total_count>100||jobs.jobs.length!==jobs.total_count||
    source?.revision!==pin.sourceRevision||!Buffer.isBuffer(source.bytes)||
    source.bytes.length<1||source.bytes.length>3000000||
    source.blobSha!==pin.sourceBlobSha||blob(source.bytes)!==pin.sourceBlobSha||
    manifest?.revision!==snapshot[repository]||!Buffer.isBuffer(manifest.bytes)||
    manifest.bytes.length<1||manifest.bytes.length>32768||
    manifest.blobSha!==blob(manifest.bytes)||
    receipt?.revision!==snapshot[repository]||!Buffer.isBuffer(receipt.bytes)||
    receipt.bytes.length<1||receipt.bytes.length>262144||
    receipt.blobSha!==publicReceiptBlob||blob(receipt.bytes)!==publicReceiptBlob)
    return null;
   // collectAuthenticatedHistorical4330 re-reads the local journals and checks
   // their hashes before delegating to the original approval and postcheck verifiers.
   return collectAuthenticatedHistorical4330({
    io,observation,operatorReceipt,issue,manifestBytes:manifest.bytes,
    sourceBytes:source.bytes,sourceRevision:pin.sourceRevision,
    postcheckEvidence:{ledgerSha256:postcheckLedgerSha256,
     publicReportBytes:receipt.bytes,issue:postIssue,run,jobs:jobs.jobs}
   });
  }catch{return null;}
 };
}
