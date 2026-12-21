import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const digest=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
// Transport integrity only. The trusted origin verifier must independently bind
// the expected digest to an authenticated original operation/ledger.
export function createRetainedResultReader({token,repositories,fetchImpl=fetch,verifyOrigin}={}){
 if(typeof verifyOrigin!=='function')throw Error('ORIGIN_VERIFIER_REQUIRED');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 return Object.freeze({async read({repository,revision,issueNumber,expectedSha256,requestId,jobId,operation}={}){
  if(!sha(revision)||!hash(expectedSha256)||!Number.isSafeInteger(issueNumber)||issueNumber<1||!/^pc-[a-z0-9-]{5,77}$/.test(requestId??'')||!/^run-[0-9]{1,20}-[0-9]{1,3}-seat-[1-6]$/.test(jobId??'')||!/^[a-z0-9-]{1,96}$/.test(operation??''))throw Error('RESULT_IDENTITY');
  const path='results/retained-pc-evidence-'+issueNumber+'-'+expectedSha256+'.json';
  const {bytes,blobSha}=await reader.file(repository,path,revision);
  if(digest(bytes)!==expectedSha256||digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')!==blobSha)throw Error('RESULT_INTEGRITY');
  const artifact=JSON.parse(bytes.toString('utf8')),report=artifact?.report;
  if(artifact.schema!=='ZGMINI_RETAINED_PC_EVIDENCE_V1'||artifact.issueNumber!==issueNumber||artifact.originalRequestId!==requestId||artifact.originalJobId!==jobId||artifact.executionReplayed!==false||report?.requestId!==requestId||report.jobId!==jobId||report.operation!==operation||!sha(report.actualExecutionSha)||report.status!=='PASS'||report.returnContract?.status!=='COMPLETE')throw Error('RESULT_BINDING');
  if(await verifyOrigin({repository,revision,issueNumber,expectedSha256,requestId,jobId,operation})!==true)throw Error('RESULT_ORIGIN');
  return {report,evidenceSha256:expectedSha256};
 }});
}
