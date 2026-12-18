import {validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
export const writerABundleOperation='writer-bundle-refresh-preimage-readonly';
// The protected authority must authenticate the original receipt, current
// host observation and approved source binding. No request is executed here.
export function createWriterABundleVerifier({readAuthenticatedCurrentBundle}={}){
 if(typeof readAuthenticatedCurrentBundle!=='function')throw Error('WRITER_A_BUNDLE_AUTHORITY_REQUIRED');
 return async function verifyWriterA(raw){
  if(raw?.request?.operation!==writerABundleOperation||raw.request.route!=='INDEPENDENT_A')return null;
  const proof=await readAuthenticatedCurrentBundle(raw);
  const o=proof?.observation;
  if(!validWriterBundleRefreshObservation(o)||proof.issueNumber!==raw.request.issueNumber||
   proof.receiptSha256!==raw.request.receiptSha256||proof.sourceBindingVerified!==true||
   proof.currentHostVerified!==true||proof.protectedOriginVerified!==true||
   proof.operationalWrites!==0||proof.repository!=='ansqhd5774-Choi/zgmini-pc-control'||
   !/^[a-f0-9]{64}$/.test(proof.evidenceSha256??''))return null;
  return {component:'WriterA',repository:proof.repository,installedSha:o.approvedTargetSourceSha,
   observedAt:proof.observedAt,evidenceSha256:proof.evidenceSha256,installationVerified:true,
   scope:'LANE_INSTALLATION',lane:'WriterA',installationUnit:'WATCHDOG_CAS_BUNDLE',comparable:false};
 };
}
