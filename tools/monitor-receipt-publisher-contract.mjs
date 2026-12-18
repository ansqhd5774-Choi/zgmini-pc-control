// Source-only publisher contract. Installed policy and authenticated read ports
// are required; a GitHub owner identity alone is not provider authentication.
import {createHash} from 'node:crypto';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>Number.isSafeInteger(x)&&x>0;
const digest=b=>createHash('sha256').update(b).digest('hex');
const deny=code=>({status:'BLOCKED',code});
export function createReceiptPublisherVerifier({policy,readPublisher,readEvidence,verifyOriginalProviders}={}){
 const capabilities=new WeakMap();
 const enabled=policy?.namespace==='7057'&&id(policy.repositoryId)&&id(policy.publisherId)&&sha(policy.publisherSourceSha)&&typeof readPublisher==='function'&&typeof readEvidence==='function'&&typeof verifyOriginalProviders==='function';
 const pin=enabled?Object.freeze({...policy}):null;
 async function authenticate(locator){
  if(!pin)return deny('PUBLISHER_POLICY_UNAVAILABLE');
  if(!locator||Object.keys(locator).length!==2||!sha(locator.revision)||!hash(locator.evidenceSha256))return deny('EVIDENCE_LOCATOR_INVALID');
  try{
   const source=await readPublisher(locator.revision);
   if(source?.repositoryId!==pin.repositoryId||source.private!==true||source.publisherId!==pin.publisherId||source.sourceSha!==pin.publisherSourceSha||source.revision!==locator.revision)return deny('PUBLISHER_IDENTITY_MISMATCH');
   const bytes=await readEvidence({revision:locator.revision,evidenceSha256:locator.evidenceSha256});
   if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>65536)return deny('EVIDENCE_BYTES_INVALID');
   const copy=Buffer.from(bytes);
   if(digest(copy)!==locator.evidenceSha256)return deny('EVIDENCE_DIGEST_MISMATCH');
   // This port must independently authenticate original Gmail, Automation and
   // GitHub observations, not accept an attestation or flag from the package.
   const record=await verifyOriginalProviders(Buffer.from(copy));
   const fields=['key','issueNumber','runId','receiptId','notificationStatus','deliveredAt'];
   if(!record||Object.keys(record).length!==fields.length||!fields.every(k=>Object.hasOwn(record,k))||! /^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(record.key??'')||!id(record.issueNumber)||!id(record.runId)||! /^gmail:[a-zA-Z0-9_-]{1,100}$/.test(record.receiptId??'')||record.notificationStatus!=='DELIVERED'||typeof record.deliveredAt!=='string'||!Number.isFinite(Date.parse(record.deliveredAt)))return deny('ORIGINAL_PROVIDER_UNVERIFIED');
   const capability=Object.freeze({});
   capabilities.set(capability,{record:Object.freeze({...record}),evidenceSha256:locator.evidenceSha256,revision:locator.revision});
   return {status:'VERIFIED_IN_PROCESS',capability};
  }catch{return deny('PUBLISHER_EVIDENCE_UNAVAILABLE');}
 }
 function consume(capability,locator){
  const value=capabilities.get(capability);
  if(!value||value.evidenceSha256!==locator?.evidenceSha256||value.revision!==locator?.revision)return null;
  capabilities.delete(capability);
  return value.record;
 }
 return Object.freeze({authenticate,consume});
}
