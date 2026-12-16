// Offline candidate comparison. The caller must independently authenticate evidence.
// Never pass raw Issue/PR/body-controlled evidence to this function.
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const SHA=/^[a-f0-9]{40}$/;
const REPO='ansqhd5774-Choi/zgmini';
const WORKER='zgmini-migration-candidate-r5';
const CHECK_NAME='Workers Builds: '+WORKER;
const unknown=reason=>Object.freeze({status:'UNKNOWN',reason});
export function compareW05BuildActiveCandidate({expectedSha,checkRuns,activeReport}={}){
 if(!SHA.test(expectedSha??''))return unknown('SOURCE_SHA_INVALID');
 if(!Array.isArray(checkRuns)||checkRuns.length!==1)return unknown('CHECK_CARDINALITY_UNVERIFIED');
 const check=checkRuns[0];
 // Structural checking only: this does not authenticate a remote API response.
 if(check?.repository!==REPO||check?.head_sha!==expectedSha||check?.name!==CHECK_NAME)
  return unknown('CHECK_PROVENANCE_UNVERIFIED');
 if(check.status!=='completed'||check.conclusion!=='success')return unknown('CHECK_NOT_SUCCESS');
 if(!Array.isArray(check.versionIds)||check.versionIds.length!==1||!UUID.test(check.versionIds[0]))
  return unknown('CHECK_VERSION_UNVERIFIED');
 if(activeReport?.status!=='PASS'||activeReport.code!=='CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED'||
  activeReport.deploymentIdentityVerified!==true||activeReport.domainVerified!==true)
  return unknown('ACTIVE_DEPLOYMENT_UNVERIFIED');
 const versions=activeReport.activeVersions;
 if(!Array.isArray(versions)||versions.length!==1||!UUID.test(versions[0]?.versionId)||
  versions[0].percentage!==100)return unknown('ACTIVE_VERSION_OR_TRAFFIC_UNVERIFIED');
 return Object.freeze({status:versions[0].versionId===check.versionIds[0]?'MATCH':'MISMATCH',
  reason:'STRUCTURAL_CANDIDATE_ONLY'});
}

// Normalize only an exact Cloudflare-authored GitHub REST check-runs response.
// Authentication of the REST response itself belongs to the approved caller.
export function normalizeW05CloudflareChecks({expectedSha,checkResponse}={}){
 if(!SHA.test(expectedSha??'')||!Array.isArray(checkResponse?.check_runs)||
  checkResponse.total_count!==checkResponse.check_runs.length)return [];
 const runs=checkResponse.check_runs.filter(c=>c?.name===CHECK_NAME);
 if(runs.length!==1)return [];
 const c=runs[0];
 if(c.head_sha!==expectedSha||c.app?.id!==85455||
  c.app?.slug!=='cloudflare-workers-and-pages'||
  c.status!=='completed'||c.conclusion!=='success')return [];
 const summary=c.output?.summary;
 if(typeof summary!=='string'||summary.length>8192)return [];
 const matches=[...summary.matchAll(/(?:^|\n)Version ID:\s*([a-f0-9-]{36})(?=\s*(?:\n|$))/g)];
 if(matches.length!==1||!UUID.test(matches[0][1]))return [];
 return [{repository:REPO,head_sha:expectedSha,name:CHECK_NAME,
  status:'completed',conclusion:'success',versionIds:[matches[0][1]]}];
}


// Read-only, fixed GitHub source-commit Check API lookup. This helper is
// deliberately NOT wired to the installed W05 operation. Its caller must
// authenticate the approved source SHA and Cloudflare operator independently.
export async function observeW05BuildActiveCandidate({
 expectedSha, githubFetch=fetch, cloudflareRead
}={}){
 if(!SHA.test(expectedSha??''))return unknown('SOURCE_SHA_INVALID');
 if(typeof githubFetch!=='function'||typeof cloudflareRead!=='function')
  return unknown('READERS_NOT_CONFIGURED');
 const api='https://api.github.com/repos/'+REPO+'/commits/'+expectedSha+
  '/check-runs?per_page=100';
 let response,checkResponse;
 try{
  response=await githubFetch(api,{
   method:'GET',redirect:'error',cache:'no-store',
   headers:{Accept:'application/vnd.github+json',
    'X-GitHub-Api-Version':'2022-11-28'},
   signal:AbortSignal.timeout(12000)
  });
  if(response?.status!==200)return unknown('CHECK_HTTP_UNVERIFIED');
  checkResponse=await response.json();
 }catch{return unknown('CHECK_TRANSPORT_UNVERIFIED');}
 const checks=normalizeW05CloudflareChecks({expectedSha,checkResponse});
 if(checks.length!==1)return unknown('CHECK_VERSION_UNVERIFIED');
 let active;
 try{active=await cloudflareRead();}
 catch{return unknown('CLOUDFLARE_READ_UNVERIFIED');}
 const candidate=compareW05BuildActiveCandidate({
  expectedSha,checkRuns:checks,activeReport:active
 });
 if(!['MATCH','MISMATCH'].includes(candidate.status))return candidate;
 // No authoritative deployment attestation until actual installed-PC
 // source/CAS and readback are independently verified.
 return Object.freeze({status:candidate.status,
  reason:'STRUCTURAL_CANDIDATE_ONLY'});
}


// Separate A-grade operation. Reuse the existing W05's fixed Cloudflare GET,
// existing OAuth and source-integrity checks. No Cloudflare state changes.
export async function inspectW05BuildActiveParity(dataRoot,expectedSha,{
 githubFetch=fetch,cloudflareRead
}={}){
 // Installed A-grade default: resolve the actual live Version's Builds commit
 // under existing PC source/OAuth guards, then query that commit's official
 // GitHub Check. Injected readers retain the historical isolated test contract.
 if(cloudflareRead===undefined&&githubFetch===fetch){
  try{
   const {inspectW05LiveBuildSource}=await import('./w05-build-source-readonly.mjs');
   return await inspectW05LiveBuildSource(dataRoot,expectedSha);
  }catch{
   return Object.freeze({status:'STATE_UNKNOWN',
    code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',buildActiveVersionMatch:false,
    comparisonOutcome:'UNKNOWN',verificationReason:'CLOUDFLARE_READ_UNVERIFIED',
    sourceShaVerified:false,providerCalls:0,d1Writes:0,operationalWrites:0,
    sqliteOpened:false});
  }
 }
 const read=cloudflareRead??(async()=>{
  const {inspectW05CloudflareActive}=await import('./w05-cloudflare-deployment-readonly.mjs');
  return inspectW05CloudflareActive(dataRoot);
 });
 const observed=await observeW05BuildActiveCandidate({
  expectedSha,githubFetch,cloudflareRead:read
 });
 // A structural candidate does not authenticate the check or deployment.
 // Do not claim a verified MATCH or operational PASS until an independent
 // source-and-deployment attestation exists in the approved PC read path.
 return Object.freeze({
  status:'STATE_UNKNOWN',
  code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',
  buildActiveVersionMatch:false,
  comparisonOutcome:observed.status,
  verificationReason:observed.reason,
  sourceShaVerified:false,
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false
 });
}
