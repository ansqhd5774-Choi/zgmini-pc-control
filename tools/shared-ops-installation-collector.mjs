// Read-only consumer of existing authenticated operational evidence.
// Providers must independently authenticate original bytes, origin and scope.
// This module does not turn a caller boolean into production authentication.
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const repo=x=>typeof x==='string'&&/^[\w.-]+\/[\w.-]+$/.test(x);
const components=Object.freeze(['Controller','WriterA','WriterB','Core']);
export function createInstallationCollector({providers,verifyEvidence,publicRepositories}={}){
 if(typeof verifyEvidence!=='function'||!providers||!Array.isArray(publicRepositories)||!publicRepositories.every(repo))throw Error('INSTALLATION_POLICY');
 const allowed=new Set(publicRepositories);
 return Object.freeze({async collect({now,maxAgeMs}={}){
  const clock=typeof now==='function'?now:()=>now;
  if(!iso(clock())||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INSTALLATION_CLOCK');
  const observations={},installations=[],previous={};
  for(const [index,component] of components.entries()){
   try{
    if(typeof providers[component]!=='function')continue;
    const raw=await providers[component]();
    const e=await verifyEvidence(component,raw),at=clock();
    if(!iso(at))continue;
    if(!e||e.component!==component||!allowed.has(e.repository)||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(at)||Date.parse(at)-Date.parse(e.observedAt)>maxAgeMs||!hash(e.evidenceSha256)||!sha(e.installedSha)||e.installationVerified!==true)continue;
    const source='sha256:'+e.evidenceSha256;
    const value={repository:e.repository,installedSha:e.installedSha,scope:'INSTALLED'};
    if(component==='Core'){
     if(e.mode!=='NATIVE'||e.selectedVerified!==true||e.selectedSha!==e.installedSha||!hash(e.selectedManifestSha256))continue;
     value.scope='VERIFIED_SELECTED_RELEASE';
     value.activeSha=e.activeVerified===true&&sha(e.activeSha)?e.activeSha:null;
     value.entryInstallSha=sha(e.entryInstallSha)&&e.entryInstallVerified===true?e.entryInstallSha:null;
    }
    if(component==='WriterA'||component==='WriterB'){
     // A/B are execution lanes, not automatically distinct installed binaries.
     if(e.scope!=='LANE_INSTALLATION'||e.lane!==component)continue;
    }
    observations[5+index]={verified:true,source,observedAt:e.observedAt,value};
    installations.push({component,repository:e.repository,installed:e.installedSha,authenticated:true,comparable:e.comparable===true&&e.overlay!==true});
    if(e.previousVerified===true&&sha(e.previousSha)&&e.previousSha!==e.installedSha&&hash(e.previousEvidenceSha256))previous[component]={sha:e.previousSha,evidenceSha256:e.previousEvidenceSha256};
   }catch{/* Missing or rejected evidence stays unknown; no raw error disclosure. */}
  }
  // A partial history must not be represented as a complete field.
  if(components.every(c=>Object.hasOwn(previous,c)))observations[9]={verified:true,source:'verified-installation-history',observedAt:clock(),value:previous};
  return {observations,installations};
 }});
}
