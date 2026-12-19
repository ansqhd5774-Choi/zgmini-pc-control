import {validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
export const writerABundleOperation='writer-bundle-refresh-preimage-readonly';
// The protected authority must authenticate the original receipt, current
// host observation and approved source binding. No request is executed here.
export function createWriterABundleVerifier({readAuthenticatedCurrentBundle,authorizePublication=async()=>false}={}){
 if(typeof readAuthenticatedCurrentBundle!=='function')throw Error('WRITER_A_BUNDLE_AUTHORITY_REQUIRED');
 return async function verifyWriterA(raw){
  if(raw?.request?.operation!==writerABundleOperation||raw.request.route!=='INDEPENDENT_CAS_WRITER_A')return null;
  const q=raw.request,r=raw.result;
  if(r?.schema!=='ZGMINI_SHARED_OFFICIAL_RESULT_V1'||r.route!==q.route||r.issueNumber!==q.issueNumber||r.executionStatus!=='PASS'||r.transferStatus!=='VERIFIED'||r.evidenceStatus!=='COMPLETE'||r.receiptSha256!==q.receiptSha256||r.evidenceSha256!==q.receiptSha256||r.details?.requestBodySha256!==q.requestBodySha256||r.details?.request?.requestId!==q.requestId||r.details.request.operation!==q.operation||!validWriterBundleRefreshObservation(r.details.observation))return null;
  const proof=await readAuthenticatedCurrentBundle(raw);
  const o=proof?.observation;
  if(!validWriterBundleRefreshObservation(o)||proof.issueNumber!==raw.request.issueNumber||
   proof.receiptSha256!==raw.request.receiptSha256||proof.requestId!==q.requestId||proof.requestBodySha256!==q.requestBodySha256||o.approvedTargetSourceSha!==r.details.observation.approvedTargetSourceSha||o.installManifestSha256!==r.details.observation.installManifestSha256||o.bundleManifestSha256!==r.details.observation.bundleManifestSha256||o.watchdogSourceSha256!==r.details.observation.watchdogSourceSha256||o.receiptPathAclSha256!==r.details.observation.receiptPathAclSha256||o.moduleHashes.some((m,i)=>m.sha256!==r.details.observation.moduleHashes[i].sha256)||proof.sourceBindingVerified!==true||
   proof.currentHostVerified!==true||proof.protectedOriginVerified!==true||
   proof.operationalWrites!==0||proof.repository!=='ansqhd5774-Choi/zgmini-pc-control'||
   !/^[a-f0-9]{64}$/.test(proof.evidenceSha256??''))return null;
  const evidence={authenticated:true,component:'WriterA',repository:proof.repository,installedSha:o.approvedTargetSourceSha,
   observedAt:proof.observedAt,evidenceSha256:proof.evidenceSha256,installationVerified:true,
   scope:'LANE_INSTALLATION',lane:'WriterA',installationUnit:'WATCHDOG_CAS_BUNDLE',comparable:false};
  return {...evidence,publicationAllowed:await authorizePublication(Object.freeze({...evidence}))===true};
 };
}
