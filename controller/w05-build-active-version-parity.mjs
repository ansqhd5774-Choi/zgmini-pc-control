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
