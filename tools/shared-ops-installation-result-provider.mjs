import {createInstallationCollector} from './shared-ops-installation-collector.mjs';
const components=['Controller','WriterA','WriterB','Core'];
// A recovered report is historical evidence, not proof of current installation.
export function createOfficialInstallationCollector({officialReader,controllerOfficialReader=officialReader,selectRequest,verifyCurrentInstallation,publicRepositories,writerExecutionProviders={}}={}){
 if(typeof officialReader?.read!=='function'||typeof selectRequest!=='function'||typeof verifyCurrentInstallation!=='function')throw Error('INSTALLATION_RESULT_AUTHORITY_REQUIRED');
 const providers=Object.fromEntries(components.map(component=>[component,async context=>{
  if(component==='WriterA'||component==='WriterB'){
   const read=writerExecutionProviders[component];
   if(typeof read!=='function')return null;
   return read(context);
  }
  const request=await selectRequest(component);
  if(!request||request.route==='INDEPENDENT_CAS_WRITER_A')return null;
  const result=await (component==='Controller'?controllerOfficialReader:officialReader).read(request);
  if(result?.schema!=='ZGMINI_SHARED_OFFICIAL_RESULT_V1'||result.route!==request.route||result.issueNumber!==request.issueNumber||result.transferStatus!=='VERIFIED'||result.evidenceStatus!=='COMPLETE')return null;
  if(component==='Controller'&&request.route==='INDEPENDENT_B'&&result.postcheckStatus!=='PASS')return null;
  if(request.route==='INDEPENDENT_CAS_WRITER_A'){
   if(result.executionStatus!=='PASS'||result.receiptSha256!==request.receiptSha256||result.evidenceSha256!==request.receiptSha256||result.details?.requestBodySha256!==request.requestBodySha256||result.details?.request?.requestId!==request.requestId||result.details.request.operation!==request.operation)return null;
  }else if(request.route==='INDEPENDENT_B'){
   if(result.executionStatus!=='SUCCEEDED'||result.details?.resultStatus!=='SUCCEEDED'||result.installationStatus!=='SUCCEEDED')return null;
  }else if(!['GENERAL_RETAINED','GENERAL_PAGED','INDEPENDENT_A'].includes(request.route)||result.executionStatus!=='PASS')return null;
  // The protected verifier must return the normalized evidence itself.
  // Never promote a historical report to authenticated/public evidence here.
  return verifyCurrentInstallation(component,{request,result});
 }]));
 return createInstallationCollector({providers,publicRepositories});
}

// Bind existing authenticated Maintenance evidence to an independently authenticated
// live Controller observation. This is a projection, not an authority or a writer.
export function createControllerInstallationVerifier({readAuthenticatedMaintenanceLedger,readAuthenticatedControllerHost,authorizePublication=async()=>false}={}){
 if(typeof readAuthenticatedMaintenanceLedger!=='function'||typeof readAuthenticatedControllerHost!=='function')throw Error('CONTROLLER_AUTHORITY_REQUIRED');
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 return async raw=>{
  try{
   const q=raw?.request,r=raw?.result;
   if(q?.route!=='INDEPENDENT_B'||r?.route!==q.route||r.issueNumber!==q.issueNumber||r.receiptSha256!==q.receiptSha256||r.evidenceSha256!==q.resultSha256||r.executionStatus!=='SUCCEEDED'||r.installationStatus!=='SUCCEEDED'||r.postcheckStatus!=='PASS'||r.transferStatus!=='VERIFIED'||r.evidenceStatus!=='COMPLETE')return null;
   const d=r.details;
   if(!sha(d?.actualControllerSha)||!hash(d.postcheckEvidenceSha256)||typeof d.requestId!=='string')return null;
   const a=await readAuthenticatedMaintenanceLedger(d.requestId),h=await readAuthenticatedControllerHost();
   if(a?.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||a.requestId!==d.requestId||a.status!=='PASS'||a.phase!=='PASS'||a.code!=='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'||a.targetSha!==d.actualControllerSha||a.actualInstalledSha!==d.actualControllerSha||a.postcheck?.status!=='PASS'||a.postcheck.actualExecutionSha!==d.actualControllerSha||!hash(a.evidenceSha256))return null;
   if(h?.repository!=='ansqhd5774-Choi/zgmini-pc-control'||h.actualControllerSha!==d.actualControllerSha||h.supervisorIdentityVerified!==true||h.supervisorFresh!==true||h.supervisorChildrenVerified!==true||h.controllerFilesVerified!==true||!hash(h.evidenceSha256)||!Number.isFinite(Date.parse(h.observedAt)))return null;
   const z=await readAuthenticatedMaintenanceLedger(d.requestId),last=await readAuthenticatedControllerHost();
   if(JSON.stringify(z)!==JSON.stringify(a)||last?.evidenceSha256!==h.evidenceSha256||last.actualControllerSha!==h.actualControllerSha||last.supervisorFresh!==true)return null;
   const evidence={component:'Controller',repository:h.repository,installedSha:h.actualControllerSha,observedAt:h.observedAt,evidenceSha256:h.evidenceSha256,installationVerified:true,comparable:false,authenticated:true};
   return {...evidence,publicationAllowed:await authorizePublication(Object.freeze({...evidence}))===true};
  }catch{return null;}
 };
}

// Match the fixed #8074 publisher's public repository scope. No raw ledger data.
export function createInstallationPublicationPolicy({publicRepositories}={}){
 const allowed=new Set(Array.isArray(publicRepositories)?publicRepositories:[]);
 return evidence=>evidence?.authenticated===true&&evidence.installationVerified===true&&
  ['Controller','WriterA'].includes(evidence.component)&&
  evidence.repository==='ansqhd5774-Choi/zgmini-pc-control'&&allowed.has(evidence.repository)&&
  /^[a-f0-9]{40}$/.test(evidence.installedSha??'')&&/^[a-f0-9]{64}$/.test(evidence.evidenceSha256??'')&&
  typeof evidence.observedAt==='string'&&Number.isFinite(Date.parse(evidence.observedAt))&&new Date(evidence.observedAt).toISOString()===evidence.observedAt&&
  (evidence.component!=='WriterA'||(evidence.scope==='LANE_INSTALLATION'&&evidence.lane==='WriterA'&&evidence.installationUnit==='WATCHDOG_CAS_BUNDLE'));
}

// Separate from installation authority. This policy never infers Writer installation.
export function createWriterExecutionPublicationPolicy({publicRepositories}={}){
 const allowed=new Set(Array.isArray(publicRepositories)?publicRepositories:[]);
 return e=>e?.authenticated===true&&e.publicationAllowed===true&&
  ['WriterA','WriterB'].includes(e.component)&&e.scope==='LANE_EXECUTION'&&
  e.lane===e.component&&e.executionVerified===true&&
  e.repository==='ansqhd5774-Choi/zgmini-pc-control'&&allowed.has(e.repository)&&
  /^[a-f0-9]{40}$/.test(e.executionSha??'')&&/^[a-f0-9]{64}$/.test(e.evidenceSha256??'')&&
  typeof e.observedAt==='string'&&Number.isFinite(Date.parse(e.observedAt))&&
  new Date(e.observedAt).toISOString()===e.observedAt;
}
