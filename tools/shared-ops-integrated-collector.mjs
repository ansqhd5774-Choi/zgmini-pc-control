import {createOfficialResultLocator,createOfficialCoreResultLocator} from './shared-ops-official-result-locator.mjs';
import {createHash} from 'node:crypto';
import {projectOfficialInstallationResult,projectOfficialPostcheckResult} from './shared-ops-official-results.mjs';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {createSharedOpsComparisonCollector} from './shared-ops-comparison-collector.mjs';
import {createSharedResourceCollector} from './shared-ops-resource-collector.mjs';
import {createInstallationCollector,projectControllerInventory,projectCoreInventory} from './shared-ops-installation-collector.mjs';
import {createOfficialControllerInventoryReader} from './shared-ops-controller-inventory-reader.mjs';
import {createOfficialWriterExecutionReader} from './shared-ops-writer-execution-reader.mjs';
import {createControllerInventoryLocator} from './shared-ops-controller-inventory-locator.mjs';
import {buildSnapshot} from './shared-ops-snapshot.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const components=['Controller','Core'];
const repoName=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(x);
// Trusted existing collectors only; no new operational authorization.
export function createIntegratedSnapshotCollector({reader,publicRepositories,installation,comparison,operating,resources,installationEvidence}={}){
 if(typeof reader?.repositorySnapshot!=='function'||!Array.isArray(publicRepositories)||!publicRepositories.length||!publicRepositories.every(repoName))throw Error('INTEGRATION_POLICY');
 const allowed=new Set(publicRepositories);
 return Object.freeze({async collect({now,maxAgeMs,previous=null}={}){
  if(!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INVALID_CLOCK');
  const observations={};
  const safe=async fn=>{try{return await fn();}catch{return null;}};
  const add=(id,value,source='integrated-public-snapshot')=>{observations[id]={verified:true,observedAt:now,source,value};};
  const merge=(input,min,max)=>{for(let id=min;id<=max;id++){const o=input?.[id];if(o?.verified===true&&iso(o.observedAt)&&Date.parse(o.observedAt)<=Date.parse(now)&&typeof o.source==='string'&&o.source&&o.value!=null)observations[id]=o;}};
  const raw=await safe(()=>reader.repositorySnapshot());
  const snapshot=raw&&Object.fromEntries([...allowed].sort().filter(r=>sha(raw[r])).map(r=>[r,raw[r]]));
  const complete=snapshot&&Object.keys(snapshot).length===allowed.size;
  if(complete){add(1,Object.keys(snapshot).map(repository=>({repository,url:'https://github.com/'+repository})));add(4,snapshot);}
  const [installed,states,resource,evidence]=await Promise.all([
   installation?safe(()=>installation.collect({now,maxAgeMs,snapshot:complete?snapshot:null})):null,
   operating?safe(()=>operating.collect({now,maxAgeMs,snapshot:complete?snapshot:null})):null,
   complete&&resources?safe(()=>resources.collect({snapshot,now,maxAgeMs})):null,
   complete?safe(()=>installationEvidence?.collect({snapshot,now,maxAgeMs})):null
  ]);
  merge(installed?.observations,5,9);merge(evidence,15,15);
  if(evidence?.postcheck?.latestVerified===true)merge(Object.fromEntries(Object.entries(projectOfficialPostcheckResult(evidence.postcheck)).map(([id,o])=>[id,{...o,latestVerified:true}])),16,16);merge(states,17,25);merge(resource,26,31);
  if(complete&&Array.isArray(installed?.installations)){
   const pins=installed.installations.filter(i=>components.includes(i.component)&&allowed.has(i.repository)&&i.authenticated===true&&sha(i.installed));
   const c=comparison?await safe(()=>comparison.collect({installations:pins,snapshot})):null;
   if(c?.main&&Object.keys(snapshot).every(r=>c.main[r]===snapshot[r])){
    const values={10:{},11:{},12:{},13:{},14:{}};
    for(const component of components){
     const pin=pins.find(i=>i.component===component),v=c.results?.[component];
     values[10][component]=v?.identity??'UNKNOWN';
     values[11][component]=v?.lineage??'UNKNOWN';
     values[12][component]=v?.pendingCommits??null;
     values[13][component]=v?.changedFiles??null;
     values[14][component]=pin?{repository:pin.repository,main:snapshot[pin.repository],installed:pin.installed,comparable:pin.comparable===true}:null;
    }
    for(const id of [10,11,12,13,14])if(Object.values(values[id]).some(v=>v!==null&&v!=='UNKNOWN'))add(id,values[id]);
   }
  }
  return buildSnapshot({observations,previous,now,maxAgeMs});
 }});
}

// Existing authenticated GitHub reader; no operational request or installation.
export function createRepositorySnapshotCollector({token,repositories,fetchImpl=fetch,officialResultLocator,controllerInventoryReader,controllerInventoryLocator,coreInventoryReader,coreInventoryLocator,writerAExecutionLocator,writerBExecutionLocator,createOperatingCollector}={}){
 const publicPolicy=repositories.filter(p=>p.private===false);
 const identityUrls=new Set(publicPolicy.map(p=>'https://api.github.com/repos/'+p.name+'/'));
 const publicFetch=(url,options)=>fetchImpl(identityUrls.has(url)?url.slice(0,-1):url,options);
 const reader=createRepositoryReader({token,repositories:publicPolicy,fetchImpl:publicFetch});
 if(controllerInventoryReader!==undefined&&controllerInventoryLocator!==undefined)throw Error('CONTROLLER_SOURCE_CONFLICT');
 if(coreInventoryReader!==undefined&&coreInventoryLocator!==undefined)throw Error('CORE_SOURCE_CONFLICT');
 if(coreInventoryLocator===true)coreInventoryReader=createOfficialCoreResultLocator({reader});
 for(const locator of [writerAExecutionLocator,writerBExecutionLocator])if(locator!==undefined&&typeof locator!=='function')throw Error('WRITER_EXECUTION_AUTHORITY_REQUIRED');
 const writerA=typeof writerAExecutionLocator==='function'?createOfficialWriterExecutionReader({reader,locate:writerAExecutionLocator,component:'WriterA'}):null;
 const writerB=typeof writerBExecutionLocator==='function'?createOfficialWriterExecutionReader({reader,locate:writerBExecutionLocator,component:'WriterB'}):null;
 if(officialResultLocator===true)officialResultLocator=createOfficialResultLocator({reader});
 const inventoryReader=typeof controllerInventoryReader==='function'?controllerInventoryReader:(typeof controllerInventoryLocator==='function'||controllerInventoryLocator===true)?createOfficialControllerInventoryReader({reader,locate:controllerInventoryLocator===true?createControllerInventoryLocator({reader}):controllerInventoryLocator}):undefined;
 const operating=typeof createOperatingCollector==='function'?createOperatingCollector({inventoryReader}):undefined;
 return createIntegratedSnapshotCollector({reader,operating,publicRepositories:publicPolicy.map(p=>p.name),resources:createSharedResourceCollector({reader}),comparison:createSharedOpsComparisonCollector({token,repositories:publicPolicy,fetchImpl:publicFetch}),installation:createInstallationCollector({publicRepositories:publicPolicy.map(p=>p.name),providers:{...(typeof inventoryReader==='function'?{Controller:async(context)=>projectControllerInventory(await inventoryReader(context))}:{}),...(typeof coreInventoryReader==='function'?{Core:async(context)=>projectCoreInventory(await coreInventoryReader(context))}:{}),...(writerA?{WriterA:writerA}:{}),...(writerB?{WriterB:writerB}:{})}}),installationEvidence:typeof officialResultLocator==='function'&&publicPolicy.some(p=>p.name==='ansqhd5774-Choi/zgmini-pc-control')?createOfficialInstallationEvidenceReader({reader,repository:'ansqhd5774-Choi/zgmini-pc-control',locate:officialResultLocator}):undefined});
}

 // Read existing official artifacts at the shared Main pin. The existing trusted
 // locator supplies authenticated result references and latest-selection evidence.
 // This adapter does not infer completeness from issue numbers or timestamps.
export function createOfficialInstallationEvidenceReader({reader,repository,locate}={}){
 if(!repoName(repository)||typeof locate!=='function'||typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function'||typeof reader?.repositorySnapshot!=='function')throw Error('OFFICIAL_EVIDENCE_READER_POLICY');
 const digest=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');
 async function read(snapshot,path){
  const f=await reader.snapshotFile(snapshot,repository,path);
  if(f.revision!==snapshot[repository]||!Buffer.isBuffer(f.bytes)||digest('sha1',Buffer.concat([Buffer.from('blob '+f.bytes.length+'\0'),f.bytes]))!==f.blobSha)throw Error('OFFICIAL_EVIDENCE_BLOB');
  return {record:JSON.parse(f.bytes.toString('utf8')),evidenceSha256:digest('sha256',f.bytes)};
 }
 return Object.freeze({async collect({snapshot,now,maxAgeMs}={}){
  try{
   const pin=snapshot??await reader.repositorySnapshot();
   if(!sha(pin?.[repository]))return {};
   const ref=await locate({snapshot:pin,repository,now,maxAgeMs,get:(path,params)=>reader.get(repository,path,params)});
   if(ref?.latestVerified!==true||ref.authenticated!==true||ref.publicationAllowed!==true||ref.revision!==pin[repository]||!/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(ref.requestId??''))return {};
   const installation=await read(pin,'results/maintenance-'+ref.requestId+'.json');
   if(installation.record.requestId!==ref.requestId)return {};
   const out=projectOfficialInstallationResult({...installation,observedAt:ref.observedAt,authenticated:true,publicationAllowed:true});
   if(out[15])out[15].latestVerified=true;
   if(/^results\/[1-9][0-9]*-[1-9][0-9]*-seat-[1-9][0-9]*\.json$/.test(ref.postcheckPath??'')&&ref.postcheckLatestVerified===true){
    try{
     const post=await read(pin,ref.postcheckPath);
     const envelope={...post,installation:installation.record,authenticated:true,publicationAllowed:true,latestVerified:true};
     if(projectOfficialPostcheckResult(envelope)[16])out.postcheck=envelope;
    }catch{}
   }
   return out;
  }catch{return {};}
 }});
}
