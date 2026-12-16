// Read-only local bridge: existing guarded W05 OAuth + authenticated GitHub CLI.
// No Builds API, credential export, deployment, installation, or D1 writes.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectW05CloudflareActive} from '../controller/w05-cloudflare-deployment-readonly.mjs';
import {normalizeW05CloudflareChecks,compareW05BuildActiveCandidate} from '../controller/w05-build-active-version-parity.mjs';
const SHA=/^[a-f0-9]{40}$/;
export async function attestLiveSource(sourceSha,{
 readActive=()=>inspectW05CloudflareActive('E:/ZGmini/data'),
 readChecks=sha=>JSON.parse(execFileSync('gh',[
  'api','--hostname','github.com',`repos/ansqhd5774-Choi/zgmini/commits/${sha}/check-runs?per_page=100`
 ],{encoding:'utf8',timeout:20000,maxBuffer:1048576,windowsHide:true,
  stdio:['ignore','pipe','ignore']}))
}={}){
 const result=(status,reason,extra={})=>({schema:'ZGMINI_W05_LOCAL_SOURCE_ATTESTATION_V1',
  at:new Date().toISOString(),status,reason,sourceSha:SHA.test(sourceSha??'')?sourceSha:null,
  sourceShaAttested:status==='PASS',operationalWrites:0,d1Writes:0,...extra});
 if(!SHA.test(sourceSha??''))return result('UNKNOWN','SOURCE_SHA_INVALID');
 let before,checks,after;
 try{before=await readActive();}catch{return result('UNKNOWN','ACTIVE_READ_FAILED');}
 if(before?.status!=='PASS')return result('UNKNOWN','ACTIVE_DEPLOYMENT_UNVERIFIED');
 try{checks=normalizeW05CloudflareChecks({expectedSha:sourceSha,checkResponse:await readChecks(sourceSha)});}
 catch{return result('UNKNOWN','GITHUB_CHECK_READ_FAILED');}
 const candidate=compareW05BuildActiveCandidate({expectedSha:sourceSha,checkRuns:checks,activeReport:before});
 if(candidate.status!=='MATCH')return result(candidate.status==='MISMATCH'?'MISMATCH':'UNKNOWN',candidate.status==='MISMATCH'?'ACTIVE_VERSION_DIFFERS_FROM_CHECK':candidate.reason);
 try{after=await readActive();}catch{return result('UNKNOWN','ACTIVE_READBACK_FAILED');}
 if(after?.status!=='PASS'||after.code!==before.code||after.domainVerified!==true||
  after.deploymentIdentityVerified!==true||!before.activeDeploymentId||
  before.activeDeploymentId!==after.activeDeploymentId||
  JSON.stringify(before.activeVersions)!==JSON.stringify(after.activeVersions))
  return result('UNKNOWN','ACTIVE_DEPLOYMENT_CHANGED');
 return result('PASS','OFFICIAL_CHECK_AND_STABLE_ACTIVE_VERSION_MATCH',{
  evidenceMethod:'GUARDED_W05_AND_AUTHENTICATED_GITHUB_CHECK',
  activeVersionSha256:createHash('sha256').update(before.activeVersions[0].versionId).digest('hex'),
  trafficPercentage:100,domainVerified:true});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const r=await attestLiveSource(process.argv.length===3?process.argv[2]:null);
 console.log(JSON.stringify(r));process.exitCode=r.status==='PASS'?0:2;
}
