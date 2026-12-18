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

// The existing official reader selects the latest result, including failures.
// Never search backwards for a successful result or invent an observation time.
export function createOfficialInstallationEvidenceCollector({readLatestInstallationResult}={}){
 if(typeof readLatestInstallationResult!=='function')throw Error('OFFICIAL_RESULT_READER_REQUIRED');
 return Object.freeze({async collect({now,maxAgeMs}={}){
  if(!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INVALID_CLOCK');
  const envelope=await readLatestInstallationResult();
  if(!iso(envelope?.observedAt)||Date.parse(envelope.observedAt)>Date.parse(now))return {};
  return projectOfficialInstallationResult(envelope);
 }});
}
