// Read-only composition of independently authenticated Git source and installed files.
// This module never installs, changes a guard, or authorizes controller execution.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readApprovedControllerEvidence,approvedEvidenceFromCli,decodeControllerProofEvidence,verifyInstalledControllerProof} from './public-controller-tree-proof.mjs';

export async function verifyApprovedInstalledController({sourceSha,getJson,git,root}={}){
 const evidence=await readApprovedControllerEvidence({sourceSha,getJson,git});
 const trusted=decodeControllerProofEvidence({bytes:evidence.bytes,
  expectedSha256:evidence.sha256,expectedSourceSha:sourceSha});
 const installed=verifyInstalledControllerProof({root,proof:trusted.proof});
 return {status:'VERIFIED_READONLY',sourceSha:trusted.proof.sourceSha,mainSha:trusted.mainSha,
  approvalMergeSha:trusted.approvalMergeSha,evidenceSha256:evidence.sha256,
  filesVerified:installed.filesVerified,executionAuthorized:false,operationalWrites:0};
}

// Reuse the existing authenticated gh/Git reader instead of accepting a host-supplied
// digest or loading candidate Controller code. The operator provides an explicit root.
export async function verifyApprovedInstalledFromCli(args,{cwd,run}={}){
 if(!Array.isArray(args)||args.length!==4||args[0]!=='--source-sha'||
    !/^[a-f0-9]{40}$/.test(args[1]??'')||args[2]!=='--root'||
    typeof args[3]!=='string'||!path.isAbsolute(args[3]))
  throw Error('APPROVED_INSTALLED_USAGE');
 const evidence=await approvedEvidenceFromCli(args.slice(0,2),{cwd,run});
 const trusted=decodeControllerProofEvidence({bytes:evidence.bytes,
  expectedSha256:evidence.sha256,expectedSourceSha:args[1]});
 const installed=verifyInstalledControllerProof({root:args[3],proof:trusted.proof});
 return {status:'VERIFIED_READONLY',sourceSha:trusted.proof.sourceSha,
  mainSha:trusted.mainSha,approvalMergeSha:trusted.approvalMergeSha,
  evidenceSha256:evidence.sha256,filesVerified:installed.filesVerified,
  executionAuthorized:false,operationalWrites:0};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=await verifyApprovedInstalledFromCli(process.argv.slice(2));
  process.stdout.write(JSON.stringify(result)+'\n');
 }catch(error){
  const code=/^[A-Z0-9_]{1,100}$/.test(error?.message??'')?
    error.message:'APPROVED_INSTALLED_READ_FAILED';
  process.stderr.write(JSON.stringify({status:'BLOCKED',code})+'\n');
  process.exitCode=1;
 }
}
