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
 const expected=installSourceFiles;
 need(a.files&&Object.keys(a.files).length===expected.length&&expected.every(p=>/^[a-f0-9]{64}$/.test(a.files[p]??'')),'INSTALL_FILE_SET_INVALID');
 if(Object.hasOwn(a,'independentControllerPolicy')){
  need(independentControllerEnabled(a),'INSTALL_EXECUTION_POLICY_INVALID');
  need(validIndependentRuntimeManifestPins(a.externalRuntimeManifestPins),'INSTALL_EXTERNAL_RUNTIME_PINS_INVALID');
 }else need(a.externalRuntimeManifestPins===undefined,'INSTALL_EXTERNAL_RUNTIME_PINS_UNEXPECTED');
 return a;
}
}
