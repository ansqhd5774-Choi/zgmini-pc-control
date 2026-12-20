// Read-only historical Owner B evidence adapter. Never starts, repairs, publishes or replays an installation.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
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
