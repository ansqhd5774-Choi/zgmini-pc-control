// #7716: Offline comparison of a live Cloudflare Worker version to its Builds
// source commit. Inputs MUST be independently read by approved/authenticated
// readers. No network calls, secret output, or production attestation here.
const SHA=/^[0-9a-f]{40}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const unknown=reason=>Object.freeze({status:'UNKNOWN',reason});
export function compareW05ActiveBuildSourceCandidate({
 expectedSha,activeReport,cloudflareBuildResponse,normalizedGithubChecks
}={}){
 if(!SHA.test(expectedSha??''))return unknown('SOURCE_SHA_INVALID');
 if(activeReport?.status!=='PASS'||
    activeReport.code!=='CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED'||
    activeReport.deploymentIdentityVerified!==true||
    activeReport.domainVerified!==true)
  return unknown('ACTIVE_DEPLOYMENT_UNVERIFIED');
 const versions=activeReport.activeVersions;
 if(!Array.isArray(versions)||versions.length!==1||
    !UUID.test(versions[0]?.versionId??'')||versions[0]?.percentage!==100)
  return unknown('ACTIVE_VERSION_OR_TRAFFIC_UNVERIFIED');
 const versionId=versions[0].versionId;
 const payload=cloudflareBuildResponse;
 if(payload?.success!==true||!payload.result||
    !payload.result.builds||typeof payload.result.builds!=='object'||
    Array.isArray(payload.result.builds))
  return unknown('BUILD_SOURCE_RESPONSE_UNVERIFIED');
 const entry=payload.result.builds[versionId];
 if(!entry||typeof entry!=='object'||Array.isArray(entry))
  return unknown('ACTIVE_BUILD_NOT_FOUND');
 if(entry.version_id!==undefined&&entry.version_id!==versionId)
  return unknown('ACTIVE_BUILD_VERSION_UNVERIFIED');
 const meta=entry.build_trigger_metadata;
 if(!UUID.test(entry.build_uuid??'')||!SHA.test(meta?.commit_hash??''))
  return unknown('ACTIVE_BUILD_SOURCE_UNVERIFIED');
 if(meta?.provider_type!=='github'||meta?.repo_name!=='zgmini'||meta?.branch!=='main')
  return unknown('ACTIVE_BUILD_REPOSITORY_UNVERIFIED');
 const checks=normalizedGithubChecks;
 if(!Array.isArray(checks)||checks.length!==1)
  return unknown('GITHUB_CHECK_UNVERIFIED');
 const check=checks[0];
 if(check?.repository!=='ansqhd5774-Choi/zgmini'||
    check.head_sha!==expectedSha||
    check.name!=='Workers Builds: zgmini-migration-candidate-r5'||
    check.status!=='completed'||check.conclusion!=='success'||
    !Array.isArray(check.versionIds)||check.versionIds.length!==1||
    check.versionIds[0]!==versionId)
  return unknown('GITHUB_CHECK_VERSION_BINDING_UNVERIFIED');
 // This only compares supplied values. The caller has not attested that the
 // Cloudflare Builds response was obtained with the installed-PC OAuth at the
 // same active-deployment observation. Do not publish as operational PASS.
 return Object.freeze({
  status:meta.commit_hash===expectedSha?'MATCH':'ACTIVE_DIFFERENT_COMMIT',
  reason:'STRUCTURAL_CANDIDATE_ONLY'
 });
}
