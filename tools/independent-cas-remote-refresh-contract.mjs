// Pure admission contract; no host writes or execution authority.
// Kept self-contained for the existing remote admission bootstrap.
const protectedAuthFiles=Object.freeze(['tools/shared-ops-watchdog-health.mjs','tools/shared-ops-install-approval.mjs','tools/shared-ops-approved-source.mjs','tools/shared-ops-approved-source-readers.mjs','tools/shared-ops-ledger-backed-installation-collector.mjs','tools/shared-ops-official-result-reader.mjs','tools/shared-ops-writer-a-bundle-verifier.mjs','tools/shared-ops-installation-ledger-selector.mjs','tools/shared-ops-installation-result-provider.mjs','tools/shared-ops-retained-result-reader.mjs','tools/shared-ops-independent-receipt-reader.mjs','tools/shared-ops-operation-evidence-reader.mjs','tools/shared-ops-maintenance-result-reader.mjs','tools/shared-ops-general-paged-result-reader.mjs','tools/shared-ops-maintenance-comment-reader.mjs','tools/shared-ops-installation-collector.mjs','tools/monitor-repository-reader.mjs','tools/shared-ops-maintenance-origin.mjs','tools/shared-ops-maintenance-delivery.mjs','controller/report-upload-verified.mjs']);
const publisherAuthFiles=Object.freeze(["tools/shared-ops-watchdog-publisher.mjs","tools/shared-ops-integrated-collector.mjs","tools/shared-ops-publisher.mjs","tools/shared-ops-official-result-locator.mjs","tools/shared-ops-official-results.mjs","tools/shared-ops-comparison-collector.mjs","tools/shared-ops-resource-collector.mjs","tools/shared-ops-controller-inventory-reader.mjs","tools/shared-ops-controller-inventory-locator.mjs","tools/shared-ops-snapshot.mjs","tools/shared-ops-comparison.mjs"]);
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
 const pins=approval.sharedOpsAuthPreimageFiles,files=approval.files;
 const authFiles=publisherAuthFiles.some(p=>Object.hasOwn(files??{},p))?[...protectedAuthFiles,...publisherAuthFiles]:protectedAuthFiles;
 const authRequested=authFiles.some(p=>Object.hasOwn(files??{},p));
 if(authRequested){
  if(request.operation!=='current-bundle-refresh'||!pins||typeof pins!=='object'||Array.isArray(pins)||Object.keys(pins).length!==authFiles.length||!authFiles.every(p=>Object.hasOwn(pins,p)&&Object.hasOwn(files,p)&&typeof files[p]==='string'&&digest.test(files[p])&&(p.startsWith('controller/')?pins[p]===files[p]:pins[p]===null||typeof pins[p]==='string'&&digest.test(pins[p]))))return null;
 }else if(pins!==undefined)return null;
 return Object.freeze({requestId:request.requestId,sourceSha,runnerName});
}
