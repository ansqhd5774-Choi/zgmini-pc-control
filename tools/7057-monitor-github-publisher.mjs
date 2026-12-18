// Read-only publisher identity provider. A verified GitHub commit is transport
// provenance only; original provider verification remains independently required.
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {createPrivateEvidenceReader} from './7057-monitor-private-evidence-reader.mjs';
import {createReceiptPublisherVerifier} from './monitor-receipt-publisher-contract.mjs';
const REPO='ansqhd5774-Choi/zgmini-private-results';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const id=x=>Number.isSafeInteger(x)&&x>0;
export function createGithubReceiptPublisher({token,policy,verifyOriginalProviders,fetchImpl=fetch}={}){
 // No default grant. The installed policy must pin the exact publication
 // commit, not a request-supplied author string or mutable branch.
 if(policy?.namespace!=='7057'||!id(policy.repositoryId)||!id(policy.publisherId)||!sha(policy.publisherSourceSha)||typeof verifyOriginalProviders!=='function')throw Error('PUBLISHER_POLICY_UNAVAILABLE');
 const pin=Object.freeze({...policy});
 const reader=createRepositoryReader({token,repositories:[{name:REPO,private:true,id:pin.repositoryId}],fetchImpl});
 const evidence=createPrivateEvidenceReader({token,repositoryId:pin.repositoryId,fetchImpl});
 async function readPublisher(revision){
  // This narrow provider supports only an independently installed exact
  // publication commit pin. It does not infer a publisher program from a commit.
  if(revision!==pin.publisherSourceSha)throw Error('PUBLISHER_REVISION_UNPINNED');
  const identity=await reader.repositoryIdentity(REPO);
  if(identity.id!==pin.repositoryId)throw Error('PUBLISHER_REPOSITORY_MISMATCH');
  const {data:c}=await reader.get(REPO,'commits/'+revision);
  if(c?.sha!==revision||c.author?.id!==pin.publisherId||c.committer?.id!==pin.publisherId||
    c.commit?.verification?.verified!==true||c.commit.verification.reason!=='valid'||
    typeof c.commit.verification.signature!=='string'||!c.commit.verification.signature||
    typeof c.commit.verification.payload!=='string'||!c.commit.verification.payload)throw Error('PUBLISHER_COMMIT_UNVERIFIED');
  return {repositoryId:identity.id,private:true,publisherId:pin.publisherId,sourceSha:revision,revision};
 }
 return createReceiptPublisherVerifier({policy:pin,readPublisher,readEvidence:evidence.readEvidence,verifyOriginalProviders});
}
