// #8072 Pure approval contract; dependencies supplied by existing installer.
export function createInstallApprovalValidator({need,independentControllerEnabled,independentCasFiles,priorWriterCasFiles,currentWriterCasFiles,legacyIndependentCasFiles,installSourceFiles,validIndependentRuntimeManifestPins}){
return function validateInstallApproval(a){
 need(a?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'&&a.scope===(independentControllerEnabled(a)?'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION':'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION'),'INSTALL_EXECUTION_SPEC_INVALID');
 need(a.mode===undefined||['UPGRADE_10_TO_11','UPGRADE_11_TO_16_WRITER_A','UPGRADE_16_TO_16_WRITER_A','UPGRADE_16_TO_19_CAS_WITH_WRITER_A','REFRESH_19_TO_19_CAS'].includes(a.mode),'INSTALL_MODE_INVALID');
 const prior=a.mode==='REFRESH_19_TO_19_CAS'?independentCasFiles:
  a.mode==='UPGRADE_11_TO_16_WRITER_A'?priorWriterCasFiles:
  ['UPGRADE_16_TO_16_WRITER_A','UPGRADE_16_TO_19_CAS_WITH_WRITER_A'].includes(a.mode)?currentWriterCasFiles:legacyIndependentCasFiles;
 need(/^[a-f0-9]{40}$/.test(a.sourceSha??'')&&/^[a-f0-9]{64}$/.test(a.preimageManifestSha256??'')&&/^[a-f0-9]{64}$/.test(a.preimageSourceSha256??'')&&/^[a-f0-9]{64}$/.test(a.receiptPathAclSha256??''),'INSTALL_APPROVAL_INVALID');
 need(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.requestId??''),'INSTALL_REQUEST_INVALID');
 if(a.mode!==undefined){
  need(/^[a-f0-9]{64}$/.test(a.preimageBundleManifestSha256??'')&&
   a.preimageBundleFiles&&typeof a.preimageBundleFiles==='object'&&!Array.isArray(a.preimageBundleFiles)&&
   Object.keys(a.preimageBundleFiles).length===prior.length&&
   prior.every(p=>/^[a-f0-9]{64}$/.test(a.preimageBundleFiles[p]??'')),
   'INSTALL_UPGRADE_PREIMAGE_INVALID');
 }else need(a.preimageBundleManifestSha256===undefined&&a.preimageBundleFiles===undefined,'INSTALL_INITIAL_PREIMAGE_UNEXPECTED');
 if(a.approvedTaskPreimages!==undefined){
  need(a.mode==='REFRESH_19_TO_19_CAS'&&a.approvedTaskPreimages&&Object.keys(a.approvedTaskPreimages).length===1&&Object.hasOwn(a.approvedTaskPreimages,'ZGMINI-PC-Local-Core'),'INSTALL_TASK_PREIMAGE_INVALID');
  const t=a.approvedTaskPreimages['ZGMINI-PC-Local-Core'];
  need(t&&Object.keys(t).length===2&&['historicalSha256','currentSha256'].every(k=>/^[a-f0-9]{64}$/.test(t[k]??'')),'INSTALL_TASK_PREIMAGE_INVALID');
 }
 const authFiles=historicalAuthRequested(a)?sharedOpsAuthFilesV3:sharedOpsPublisherAuthFiles.some(p=>Object.hasOwn(a.files??{},p))?sharedOpsAuthFilesV2:sharedOpsAuthFiles;
 const authRequested=authFiles.some(p=>Object.hasOwn(a.files??{},p));
 const pins=a.sharedOpsAuthPreimageFiles;
 need(authRequested? a.mode==='REFRESH_19_TO_19_CAS'&&pins&&typeof pins==='object'&&!Array.isArray(pins)&&Object.keys(pins).length===authFiles.length&&authFiles.every(p=>Object.hasOwn(pins,p)&&(pins[p]===null||/^[a-f0-9]{64}$/.test(pins[p]??''))):pins===undefined,'INSTALL_SHARED_AUTH_APPROVAL_INVALID');
 const expected=installSourceFiles;
 need(a.files&&Object.keys(a.files).length===expected.length&&expected.every(p=>/^[a-f0-9]{64}$/.test(a.files[p]??'')),'INSTALL_FILE_SET_INVALID');
 if(Object.hasOwn(a,'independentControllerPolicy')){
  need(independentControllerEnabled(a),'INSTALL_EXECUTION_POLICY_INVALID');
  need(validIndependentRuntimeManifestPins(a.externalRuntimeManifestPins),'INSTALL_EXTERNAL_RUNTIME_PINS_INVALID');
 }else need(a.externalRuntimeManifestPins===undefined,'INSTALL_EXTERNAL_RUNTIME_PINS_UNEXPECTED');
 return a;
}
}

export const legacyIndependentCasFiles=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs'
]);
export const priorWriterCasFiles=Object.freeze([
 ...legacyIndependentCasFiles,'tools/independent-controller-b-observation.mjs'
]);
// V1 refresh receipts describe the historical 16-file installed generation.
export const currentWriterCasFiles=Object.freeze([
 ...priorWriterCasFiles,
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs'
]);

export const sharedOpsAuthFiles=Object.freeze(['tools/shared-ops-watchdog-health.mjs','tools/shared-ops-install-approval.mjs','tools/shared-ops-approved-source.mjs','tools/shared-ops-approved-source-readers.mjs','tools/shared-ops-ledger-backed-installation-collector.mjs','tools/shared-ops-official-result-reader.mjs','tools/shared-ops-writer-a-bundle-verifier.mjs','tools/shared-ops-installation-ledger-selector.mjs','tools/shared-ops-installation-result-provider.mjs','tools/shared-ops-retained-result-reader.mjs','tools/shared-ops-independent-receipt-reader.mjs','tools/shared-ops-operation-evidence-reader.mjs','tools/shared-ops-maintenance-result-reader.mjs','tools/shared-ops-general-paged-result-reader.mjs','tools/shared-ops-maintenance-comment-reader.mjs','tools/shared-ops-installation-collector.mjs','tools/monitor-repository-reader.mjs','tools/shared-ops-maintenance-origin.mjs','tools/shared-ops-maintenance-delivery.mjs','controller/report-upload-verified.mjs']);
export function createInstallApprovalContract({need,independentControllerEnabled,independentCasFiles,validIndependentRuntimeManifestPins}){
 const legacyInstallSourceFiles=Object.freeze([...independentCasFiles,'tools/runner-watchdog.mjs','tools/independent-cas-install.mjs','tools/independent-cas-remote-refresh-contract.mjs','watchdog-b/guardian-rotate.vbs',
 'tools/maintenance-lock.mjs','tools/install-runner-watchdog.mjs','watchdog-b/upgrade.mjs','watchdog-b/contract.mjs',
 'watchdog-b/standby-r4-contract.mjs','watchdog-b/standby-r5-contract.mjs','watchdog-b/standby-r6-contract.mjs','tools/independent-cas-refresh-preflight-report.mjs','.github/workflows/pc-independent-cas-refresh-preflight.yml']);
const installSourceFiles=Object.freeze([...legacyInstallSourceFiles,...sharedOpsAuthFiles]);


 const validateInstallApproval=a=>{
 const expected=historicalAuthRequested(a)?[...legacyInstallSourceFiles,...sharedOpsAuthFilesV3]:sharedOpsPublisherAuthFiles.some(p=>Object.hasOwn(a?.files??{},p))?[...legacyInstallSourceFiles,...sharedOpsAuthFilesV2]:sharedOpsAuthFiles.some(p=>Object.hasOwn(a?.files??{},p))?installSourceFiles:legacyInstallSourceFiles;
 return createInstallApprovalValidator({need,independentControllerEnabled,independentCasFiles,priorWriterCasFiles,currentWriterCasFiles,legacyIndependentCasFiles,installSourceFiles:expected,validIndependentRuntimeManifestPins})(a);
 };
 return Object.freeze({validateInstallApproval,installSourceFiles,legacyInstallSourceFiles});
}

 // Explicit owner-approved preimages: null means absent, never unknown.
export function planSharedOpsAuthInstall({approval,installed,readDigest,hash}){
 const deny=()=>{throw Error('INSTALL_SHARED_AUTH_PREIMAGE_INVALID');};
 const pins=approval?.sharedOpsAuthPreimageFiles;
 if(!pins||typeof pins!=='object'||Array.isArray(pins)||Object.keys(pins).length!==sharedOpsAuthFiles.length)deny();
 const prior=installed?.sharedOpsAuthManifest;
 if(prior!==undefined){
  if(prior?.schema!=='ZGMINI_SHARED_OPS_AUTH_V1'||Object.keys(prior).length!==2||!Array.isArray(prior.files)||prior.files.length!==sharedOpsAuthFiles.length||hash(JSON.stringify(prior))!==installed.sharedOpsAuthManifestSha256)deny();
 }else if(installed?.sharedOpsAuthManifestSha256!==undefined)deny();
 const entries=sharedOpsAuthFiles.map((path,i)=>{
  const before=pins[path],after=approval.files?.[path];
  if(!Object.hasOwn(pins,path)||!(before===null||/^[a-f0-9]{64}$/.test(before??''))||!/^[a-f0-9]{64}$/.test(after??''))deny();
  if(prior){const p=prior.files[i];if(!p||Object.keys(p).length!==2||p.path!==path||p.sha256!==before||before===null)deny();}
  if(readDigest(path)!==before)deny();
  // Shared Controller-owned file may be adopted but not replaced by CAS.
  if(path.startsWith('controller/')&&(before===null||before!==after))deny();
  return Object.freeze({path,before,after,action:before===after?'KEEP':before===null?'CREATE':'REPLACE'});
 });
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V1',files:entries.map(({path,after})=>({path,sha256:after}))};
 return {entries,manifest,manifestSha256:hash(JSON.stringify(manifest))};
}
export function verifySharedOpsAuthRecovery({plan,readDigest,readBackupDigest,phase}){
 if(!['PREIMAGE','POSTIMAGE'].includes(phase)||!Array.isArray(plan?.entries)||plan.entries.length!==sharedOpsAuthFiles.length)return false;
 try{return plan.entries.every((e,i)=>e.path===sharedOpsAuthFiles[i]&&readDigest(e.path)===(phase==='PREIMAGE'?e.before:e.after)&&readBackupDigest(e.path)===e.before);}catch{return false;}
}

// Candidate publication closure; not admitted by the existing V1 installation contract.
export const sharedOpsPublisherAuthFiles=Object.freeze(["tools/shared-ops-watchdog-publisher.mjs","tools/shared-ops-integrated-collector.mjs","tools/shared-ops-publisher.mjs","tools/shared-ops-official-result-locator.mjs","tools/shared-ops-official-results.mjs","tools/shared-ops-comparison-collector.mjs","tools/shared-ops-resource-collector.mjs","tools/shared-ops-controller-inventory-reader.mjs","tools/shared-ops-controller-inventory-locator.mjs","tools/shared-ops-snapshot.mjs","tools/shared-ops-comparison.mjs"]);

export const sharedOpsAuthFilesV2=Object.freeze([...sharedOpsAuthFiles,...sharedOpsPublisherAuthFiles]);
export const sharedOpsHistoricalAuthFiles=Object.freeze(['tools/shared-ops-controller-installation-state.mjs','tools/shared-ops-independent-ledger-adapter.mjs','tools/shared-ops-independent-ledger-auth.mjs','tools/maintenance-contract.mjs','tools/source-bundle-register.mjs']);
export const sharedOpsAuthFilesV3=Object.freeze([...sharedOpsAuthFilesV2,...sharedOpsHistoricalAuthFiles]);
export const historicalAuthRequested=a=>sharedOpsHistoricalAuthFiles.some(p=>Object.hasOwn(a?.files??{},p));

// Pure expansion planner. Existing V1 admission and recovery remain unchanged.
export function planSharedOpsAuthExpansion({approval,installed,readDigest,hash}={}){
 const deny=()=>{throw Error('INSTALL_SHARED_AUTH_EXPANSION_INVALID');};
 const prior=installed?.sharedOpsAuthManifest,pins=approval?.sharedOpsAuthPreimageFiles;
 const priorPaths=prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'?sharedOpsAuthFilesV2:prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V1'?sharedOpsAuthFiles:null;
 const first=installed&&typeof installed==='object'&&!Array.isArray(installed)&&!Object.hasOwn(installed,'sharedOpsAuthManifest')&&!Object.hasOwn(installed,'sharedOpsAuthManifestSha256');
 if(approval?.mode!=='REFRESH_19_TO_19_CAS'||(!first&&(!priorPaths||Object.keys(prior).length!==2||!Array.isArray(prior.files)||prior.files.length!==priorPaths.length||hash(JSON.stringify(prior))!==installed.sharedOpsAuthManifestSha256))||!pins||typeof pins!=='object'||Array.isArray(pins)||Object.keys(pins).length!==sharedOpsAuthFilesV2.length)deny();
 const entries=sharedOpsAuthFilesV2.map((path,i)=>{
  const before=pins[path],after=approval.files?.[path];
  if(!Object.hasOwn(pins,path)||!(before===null||/^[a-f0-9]{64}$/.test(before??''))||!/^[a-f0-9]{64}$/.test(after??'')||readDigest(path)!==before)deny();
  if(!first&&i<priorPaths.length){const p=prior.files[i];if(!p||Object.keys(p).length!==2||p.path!==path||p.sha256!==before||before===null)deny();}
  if(path.startsWith('controller/')&&(before===null||before!==after))deny();
  if(first&&!path.startsWith('controller/')&&before!==null)deny();
  return Object.freeze({path,before,after,action:before===after?'KEEP':before===null?'CREATE':'REPLACE'});
 });
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V2',files:entries.map(({path,after})=>({path,sha256:after}))};
 return {entries,manifest,manifestSha256:hash(JSON.stringify(manifest))};
}
export function verifySharedOpsAuthExpansionRecovery({plan,readDigest,readBackupDigest,phase}={}){
 if(!['PREIMAGE','POSTIMAGE'].includes(phase)||!Array.isArray(plan?.entries)||plan.entries.length!==sharedOpsAuthFilesV2.length)return false;
 try{return plan.entries.every((e,i)=>e.path===sharedOpsAuthFilesV2[i]&&(e.before===null||/^[a-f0-9]{64}$/.test(e.before))&&/^[a-f0-9]{64}$/.test(e.after)&&readDigest(e.path)===(phase==='PREIMAGE'?e.before:e.after)&&readBackupDigest(e.path)===e.before);}catch{return false;}
}

export function planSharedOpsAuthHistoricalExpansion({approval,installed,readDigest,hash}={}){
 const deny=()=>{throw Error('INSTALL_SHARED_AUTH_EXPANSION_INVALID');};
 const prior=installed?.sharedOpsAuthManifest,pins=approval?.sharedOpsAuthPreimageFiles;
 const priorPaths=prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V3'?sharedOpsAuthFilesV3:prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'?sharedOpsAuthFilesV2:prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V1'?sharedOpsAuthFiles:null;
 const first=installed&&typeof installed==='object'&&!Array.isArray(installed)&&!Object.hasOwn(installed,'sharedOpsAuthManifest')&&!Object.hasOwn(installed,'sharedOpsAuthManifestSha256');
 if(approval?.mode!=='REFRESH_19_TO_19_CAS'||(!first&&(!priorPaths||Object.keys(prior).length!==2||!Array.isArray(prior.files)||prior.files.length!==priorPaths.length||hash(JSON.stringify(prior))!==installed.sharedOpsAuthManifestSha256))||!pins||typeof pins!=='object'||Array.isArray(pins)||Object.keys(pins).length!==sharedOpsAuthFilesV3.length)deny();
 const entries=sharedOpsAuthFilesV3.map((path,i)=>{
  const before=pins[path],after=approval.files?.[path];
  if(!Object.hasOwn(pins,path)||!(before===null||/^[a-f0-9]{64}$/.test(before??''))||!/^[a-f0-9]{64}$/.test(after??'')||readDigest(path)!==before)deny();
  if(!first&&i<priorPaths.length){const p=prior.files[i];if(!p||Object.keys(p).length!==2||p.path!==path||p.sha256!==before||before===null)deny();}
  if(path.startsWith('controller/')&&(before===null||before!==after))deny();
  if((first||i>=priorPaths.length)&&!path.startsWith('controller/')&&before!==null)deny();
  return Object.freeze({path,before,after,action:before===after?'KEEP':before===null?'CREATE':'REPLACE'});
 });
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V3',files:entries.map(({path,after})=>({path,sha256:after}))};
 return {entries,manifest,manifestSha256:hash(JSON.stringify(manifest))};
}
export function verifySharedOpsAuthHistoricalRecovery({plan,readDigest,readBackupDigest,phase}={}){
 if(plan?.manifest?.schema!=='ZGMINI_SHARED_OPS_AUTH_V3'||!['PREIMAGE','POSTIMAGE'].includes(phase)||!Array.isArray(plan.entries)||plan.entries.length!==sharedOpsAuthFilesV3.length)return false;
 try{return plan.entries.every((e,i)=>e.path===sharedOpsAuthFilesV3[i]&&(e.before===null||/^[a-f0-9]{64}$/.test(e.before))&&/^[a-f0-9]{64}$/.test(e.after)&&readDigest(e.path)===(phase==='PREIMAGE'?e.before:e.after)&&readBackupDigest(e.path)===e.before);}catch{return false;}
}
