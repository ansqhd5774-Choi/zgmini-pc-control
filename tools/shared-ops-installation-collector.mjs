// Read-only consumer of existing authenticated operational evidence.
// Consume only normalized evidence from the existing trusted official result reader.
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const repo=x=>typeof x==='string'&&/^[\w.-]+\/[\w.-]+$/.test(x);
const installationUnits=Object.freeze(['Controller','Core']);
const components=Object.freeze(['Controller','WriterA','WriterB','Core']);
export function createInstallationCollector({providers,publicRepositories}={}){
 if(!providers||!Array.isArray(publicRepositories)||!publicRepositories.every(repo))throw Error('INSTALLATION_POLICY');
 const allowed=new Set(publicRepositories);
 return Object.freeze({async collect({now,maxAgeMs,snapshot}={}){
  const clock=typeof now==='function'?now:()=>now;
  if(!iso(clock())||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INSTALLATION_CLOCK');
  const observations={},installations=[],previous={};
  for(const [index,component] of components.entries()){
   try{
    if(typeof providers[component]!=='function')continue;
    const e=await providers[component]({now:clock(),maxAgeMs,snapshot}),at=clock();
    if(!iso(at))continue;
    if(e?.historicalOnly===true||e?.authenticated!==true||e.publicationAllowed!==true||e.component!==component||!allowed.has(e.repository)||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(at)||Date.parse(at)-Date.parse(e.observedAt)>maxAgeMs||!hash(e.evidenceSha256))continue;
    const source='sha256:'+e.evidenceSha256;
    if(component==='WriterA'||component==='WriterB'){
     if(e.scope!=='LANE_EXECUTION'||e.lane!==component||e.executionVerified!==true||!sha(e.executionSha))continue;
     observations[5+index]={verified:true,source,observedAt:e.observedAt,value:{repository:e.repository,executionSha:e.executionSha,scope:'VERIFIED_LANE_EXECUTION'}};
     continue;
    }
    if(!sha(e.installedSha)||e.installationVerified!==true)continue;
    const value={repository:e.repository,installedSha:e.installedSha,scope:'INSTALLED'};
    if(component==='Core'){
     if(e.mode!=='NATIVE'||e.selectedVerified!==true||e.selectedSha!==e.installedSha||!hash(e.selectedManifestSha256))continue;
     value.scope='VERIFIED_SELECTED_RELEASE';
     value.activeSha=e.activeVerified===true&&sha(e.activeSha)?e.activeSha:null;
     value.entryInstallSha=sha(e.entryInstallSha)&&e.entryInstallVerified===true?e.entryInstallSha:null;
    }
    observations[5+index]={verified:true,source,observedAt:e.observedAt,value};
    installations.push({component,repository:e.repository,installed:e.installedSha,authenticated:true,comparable:e.comparable===true&&e.overlay!==true});
    if(e.previousVerified===true&&sha(e.previousSha)&&e.previousSha!==e.installedSha&&hash(e.previousEvidenceSha256))previous[component]={sha:e.previousSha,evidenceSha256:e.previousEvidenceSha256};
   }catch{/* Missing or rejected evidence stays unknown; no raw error disclosure. */}
  }
  // A partial history must not be represented as a complete field.
  if(installationUnits.every(c=>Object.hasOwn(previous,c)))observations[9]={verified:true,source:'verified-installation-history',observedAt:clock(),value:previous};
  return {observations,installations};
 }});
}

 // Normalize an existing authenticated process-inventory result; never infer
 // current installation from a maintenance completion or execution SHA.
export function projectControllerInventory({record,repository,evidenceSha256,authenticated,publicationAllowed}={}){
 const m=record?.maintenance;
 if(repository!=='ansqhd5774-Choi/zgmini-pc-control'||authenticated!==true||publicationAllowed!==true||!hash(evidenceSha256)||
 record?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'||record.status!=='PASS'||record.code!=='PROCESS_INVENTORY_COLLECTED'||
 record.role!=='operating'||record.operationalWrites!==0||record.providerCalls!==0||record.d1Writes!==0||
 m?.status!=='PASS'||m.code!=='MAINTENANCE_SOURCE_READONLY'||m.localRuntimeObservation!=='OBSERVED'||m.integrityState!=='VERIFIED'||
 m.runtimeSignals?.controllerFilesVerified!==true||m.controllerFilesVerified===false||!sha(m.actualControllerSha)||!iso(m.observedAtUtc)||
 m.installLockReadbackVerified!==true||m.installLockHeld!==false||m.installLockRecoveryRequired!==false)return null;
 return {component:'Controller',repository,authenticated:true,publicationAllowed:true,evidenceSha256,observedAt:m.observedAtUtc,installedSha:m.actualControllerSha,installationVerified:true,comparable:false};
}

 // Project the authenticated original core-status report, not a request SHA
 // or a public summary. The caller supplies the authenticated observation time.
export function projectCoreInventory({record,repository,evidenceSha256,authenticated,publicationAllowed,observedAt,historicalOnly}={}){
 const n=record?.result?.core?.nativeCore,s=n?.selected,a=n?.active;
 if(historicalOnly===true||repository!=='ansqhd5774-Choi/zgmini'||authenticated!==true||publicationAllowed!==true||!hash(evidenceSha256)||!iso(observedAt)||
 record?.schema!=='ZGMINI_PC_RESULT_V1'||record.operation!=='core-status'||record.status!=='PASS'||
 n?.status!=='PASS'||n.code!=='NATIVE_CORE_OBSERVED'||n.mode!=='NATIVE'||
 n.operationalWrites!==0||n.providerCalls!==0||n.d1Writes!==0||n.sqliteOpened!==false||
 s?.status!=='VERIFIED'||!sha(s.sourceSha)||!hash(s.manifestSha256))return null;
 const activeVerified=a?.status==='VERIFIED'&&a.verified===true&&a.taskOriginVerified===true&&sha(a.sourceSha)&&hash(a.manifestSha256);
 return {component:'Core',repository,authenticated:true,publicationAllowed:true,evidenceSha256,observedAt,
 installedSha:s.sourceSha,installationVerified:true,mode:'NATIVE',selectedVerified:true,selectedSha:s.sourceSha,
 selectedManifestSha256:s.manifestSha256,activeVerified,activeSha:activeVerified?a.sourceSha:null,comparable:false};
}
