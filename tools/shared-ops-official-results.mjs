// Projection only. Input must come from the existing trusted official result reader.
// Historical artifacts never establish current installed state.
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
export function projectOfficialInstallationResult({record,observedAt,evidenceSha256,authenticated,publicationAllowed}={}){
 if(authenticated!==true||publicationAllowed!==true||!iso(observedAt)||! /^[a-f0-9]{64}$/.test(evidenceSha256??''))return {};
 const source='sha256:'+evidenceSha256;
 const obs=value=>({verified:true,source,observedAt,value});
 if(record?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&record.status==='SUCCEEDED'&&record.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'&&record.lastPass==='PASS'&&record.firstFail==='NONE'&&sha(record.actualControllerSha)&&record.actualControllerSha===record.targetControllerSha){
  return {15:obs({scope:'CONTROLLER_INSTALLATION_RESULT',status:'PASS',installedSha:record.actualControllerSha})};
 }
 if(record?.schema==='ZGMINI_INDEPENDENT_CAS_10_TO_11_RECOVERY_V1'&&record.install?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&record.install.status==='PASS'&&record.install.code==='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'&&sha(record.install.sourceSha)&&record.install.at===observedAt){
  return {15:obs({scope:'INDEPENDENT_CAS_INSTALLATION_RESULT',status:'PASS',installedSha:record.install.sourceSha})};
 }
 return {};
}


 // Historical postcheck projection; the caller must establish latest-result completeness separately.
export function projectOfficialPostcheckResult({installation,record,evidenceSha256,authenticated,publicationAllowed}={}){
 if(authenticated!==true||publicationAllowed!==true||! /^[a-f0-9]{64}$/.test(evidenceSha256??''))return {};
 if(installation?.schema!=='ZGMINI_PC_MAINTENANCE_RESULT_V1'||installation.status!=='SUCCEEDED'||installation.code!=='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'||installation.lastPass!=='PASS'||installation.firstFail!=='NONE'||!sha(installation.actualControllerSha)||installation.actualControllerSha!==installation.targetControllerSha||typeof installation.requestId!=='string'||!/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(installation.requestId))return {};
 if(record?.schema!=='ZGMINI_PC_RESULT_V1'||record.requestId!==installation.requestId+'-postcheck'||record.operation!=='core-status'||record.status!=='PASS'||record.code!=='CORE_READONLY_DIAGNOSIS'||record.reused===true||record.actualExecutionSha!==installation.actualControllerSha||record.controlSourceSha!==installation.actualControllerSha||!iso(record.startedAt)||!iso(record.finishedAt)||Date.parse(record.finishedAt)<Date.parse(record.startedAt)||record.exitCode!==0||record.operationalWrites!==0||record.providerCalls!==0||record.d1Writes!==0||record.protectedStateUnchanged!==true||! /^[a-f0-9]{64}$/.test(record.protectedBeforeSha256??'')||record.protectedBeforeSha256!==record.protectedAfterSha256||record.returnContract?.status!=='COMPLETE'||!Array.isArray(record.returnContract.missingFields)||record.returnContract.missingFields.length!==0)return {};
 return {16:{verified:true,source:'sha256:'+evidenceSha256,observedAt:record.finishedAt,value:{scope:'CONTROLLER_POSTCHECK_RESULT',status:'PASS',installedSha:installation.actualControllerSha}}};
}
