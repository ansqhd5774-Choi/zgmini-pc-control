// Read-only composition of existing independently authenticated Git source
// and installed-file verification. No installation or execution permission.
import {readApprovedControllerEvidence,decodeControllerProofEvidence,verifyInstalledControllerProof} from './public-controller-tree-proof.mjs';

export async function verifyApprovedInstalledController({sourceSha,getJson,git,root}={}){
 const evidence=await readApprovedControllerEvidence({sourceSha,getJson,git});
 const trusted=decodeControllerProofEvidence({bytes:evidence.bytes,
  expectedSha256:evidence.sha256,expectedSourceSha:sourceSha});
 const installed=verifyInstalledControllerProof({root,proof:trusted.proof});
 return {status:'VERIFIED_READONLY',sourceSha:trusted.proof.sourceSha,mainSha:trusted.mainSha,
  approvalMergeSha:trusted.approvalMergeSha,evidenceSha256:evidence.sha256,
  filesVerified:installed.filesVerified,executionAuthorized:false,operationalWrites:0};
}
