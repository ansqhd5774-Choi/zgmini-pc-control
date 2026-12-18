// Read-only evidence transport. This does not authenticate the original publisher.
import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const REPO='ansqhd5774-Choi/zgmini-private-results';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function createPrivateEvidenceReader({token,repositoryId,fetchImpl=fetch}={}){
 if(!Number.isSafeInteger(repositoryId)||repositoryId<1)throw Error('EVIDENCE_REPOSITORY_POLICY');
 const reader=createRepositoryReader({token,repositories:[{name:REPO,private:true,id:repositoryId}],fetchImpl});
 async function readEvidence({revision,evidenceSha256}={}){
  if(!sha(revision)||!hash(evidenceSha256))throw Error('EVIDENCE_LOCATOR_INVALID');
  const identity=await reader.repositoryIdentity(REPO);
  if(identity.id!==repositoryId)throw Error('EVIDENCE_REPOSITORY_IDENTITY');
  const path='monitor/7057/receipts/'+evidenceSha256+'.json';
  const {bytes,blobSha}=await reader.file(REPO,path,revision);
  if(bytes.length<1||bytes.length>65536)throw Error('EVIDENCE_SIZE');
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(blob!==blobSha||createHash('sha256').update(bytes).digest('hex')!==evidenceSha256)throw Error('EVIDENCE_INTEGRITY');
  return Buffer.from(bytes);
 }
 return Object.freeze({readEvidence});
}
