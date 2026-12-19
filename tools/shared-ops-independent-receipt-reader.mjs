import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const repository='ansqhd5774-Choi/zgmini-pc-control',ownerId=327938088,owner='ansqhd5774-Choi';
const titles={A:new Set(['pc-independent-job','pc-independent-research']),B:new Set(['pc-controller-update','pc-r6-host-register','pc-theme-nine-r54-sixfile-install','pc-source-bundle-register','pc-writer-source-install'])};
// Protected receipt transport and origin verification remain existing authority responsibilities.
export function createIndependentReceiptReader({token,repositories,fetchImpl=fetch,readProtectedReceipt,verifyOrigin}={}){
 if(typeof readProtectedReceipt!=='function'||typeof verifyOrigin!=='function')throw Error('RECEIPT_AUTHORITY_REQUIRED');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 return Object.freeze({async read({issueNumber,grade,expectedSha256}={}){
  if(!Number.isSafeInteger(issueNumber)||issueNumber<1||!['A','B'].includes(grade)||!hash(expectedSha256))throw Error('RECEIPT_IDENTITY');
  const identity=await reader.repositoryIdentity(repository);
  if(identity.id!==1442936296||identity.private!==false)throw Error('RECEIPT_REPOSITORY');
  const {data:issue}=await reader.get(repository,'issues/'+issueNumber);
  if(issue.number!==issueNumber||issue.pull_request||issue.user?.id!==ownerId||issue.user.login!==owner||!titles[grade].has(issue.title)||typeof issue.body!=='string'||!Array.isArray(issue.labels)||!issue.labels.some(x=>x.name==='pc-independent'))throw Error('RECEIPT_ISSUE');
  const request=JSON.parse(issue.body),bodyDigest=digest(issue.body);
  const bytes=await readProtectedReceipt({repository,issueNumber,filename:'independent-job-'+issueNumber+'.json'});
  if(!Buffer.isBuffer(bytes)||bytes.length<2||bytes.length>16384||digest(bytes)!==expectedSha256)throw Error('RECEIPT_INTEGRITY');
  const receipt=JSON.parse(bytes.toString('utf8'));
  if(receipt.schema!=='ZGMINI_INDEPENDENT_JOB_RECEIPT_V1'||receipt.issueNumber!==issueNumber||receipt.grade!==grade||receipt.bodyDigest!==bodyDigest||receipt.resumeAllowed===true||!['PASS','FAIL','BLOCKED','UNKNOWN','STATE_UNKNOWN','SUCCEEDED','RECOVERY_REQUIRED'].includes(receipt.status))throw Error('RECEIPT_BINDING');
  if(grade==='A'&&receipt.status==='PASS'&&!sha(receipt.actualExecutionSha))throw Error('RECEIPT_EXECUTION_SHA');
  if(grade==='B'&&receipt.maintenanceRequestId!==request.requestId)throw Error('RECEIPT_MAINTENANCE_ID');
  if(await verifyOrigin({repository,issueNumber,grade,bodyDigest,expectedSha256})!==true)throw Error('RECEIPT_ORIGIN');
  return {issueNumber,grade,status:receipt.status,evidenceSha256:expectedSha256,actualExecutionSha:grade==='A'&&sha(receipt.actualExecutionSha)?receipt.actualExecutionSha:null,maintenanceRequestId:grade==='B'?receipt.maintenanceRequestId:null,operationEvidence:receipt.operationEvidence??null,operationEvidenceRef:receipt.operationEvidenceRef??null};
 }});
}
