// Pure admission contract; no host writes or execution authority.
export function validateRemoteRefreshBinding({request,approval,runnerName,sourceSha}={}){
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 const sha=/^[a-f0-9]{40}$/;
 const digest=/^[a-f0-9]{64}$/;
 if(!request||typeof request!=='object'||Array.isArray(request)||!approval||typeof approval!=='object'||Array.isArray(approval)||Object.keys(request).length!==5||
 !['schema','operation','requestId','sourceSha','runnerName'].every(k=>Object.hasOwn(request,k))||
 request.schema!=='ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1'||
 !['writer-bundle-refresh','current-bundle-refresh'].includes(request.operation)||
 !uuid.test(request.requestId??'')||
 !sha.test(sourceSha??'')||request.sourceSha!==sourceSha||
 !/^zgmini-pc-0[1-6]$/.test(runnerName??'')||request.runnerName!==runnerName||
 approval.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'||
 !(
  (request.operation==='writer-bundle-refresh'&&
   approval.scope==='OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION'&&
   approval.mode==='UPGRADE_16_TO_19_CAS_WITH_WRITER_A')||
  (request.operation==='current-bundle-refresh'&&
   approval.scope==='OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION'&&
   approval.mode==='REFRESH_19_TO_19_CAS')
 )||
 approval.requestId!==request.requestId||approval.sourceSha!==sourceSha||
 approval.expectedRunnerName!==runnerName||
 !digest.test(approval.preimageManifestSha256??'')||
 !digest.test(approval.preimageSourceSha256??'')||
 !digest.test(approval.preimageBundleManifestSha256??'')||
 !digest.test(approval.receiptPathAclSha256??''))return null;
 return Object.freeze({requestId:request.requestId,sourceSha,runnerName});
}
