import {createOfficialResultLocator,createOfficialCoreResultLocator,createOfficialWriterExecutionLocator} from './shared-ops-official-result-locator.mjs';
import {createHash} from 'node:crypto';
import {projectOfficialInstallationResult,projectOfficialPostcheckResult} from './shared-ops-official-results.mjs';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {createSharedOpsComparisonCollector} from './shared-ops-comparison-collector.mjs';
import {createSharedResourceCollector} from './shared-ops-resource-collector.mjs';
import {createInstallationCollector,projectControllerInventory,projectCoreInventory} from './shared-ops-installation-collector.mjs';
import {createOfficialControllerInventoryReader} from './shared-ops-controller-inventory-reader.mjs';
import {createControllerInventoryLocator} from './shared-ops-controller-inventory-locator.mjs';
import {buildSnapshot} from './shared-ops-snapshot.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const components=['Controller','Core'];
const controlRepo='ansqhd5774-Choi/zgmini-pc-control';
const canonicalPin=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonicalPin).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalPin(x[k])).join(',')+'}';
function attestDocument(id,o,snapshot,now){
 const revision=snapshot[controlRepo],docs=o?.value?.documents;
 if(![26,27].includes(id)||o?.verified!==true||!sha(revision)||o.source!==controlRepo+'@'+revision||!Array.isArray(docs)||docs.length!==2||!docs.every(d=>d.repository===controlRepo&&d.revision===revision&&sha(d.blobSha)))return o;
 const expected=id===26?['AGENTS.md','docs/GENERAL_CHAT_START.md']:['docs/PC_AUTOMATION_STANDARD.md','docs/operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md'];
 if(!expected.every(p=>docs.some(d=>d.path===p)))return o;
 const pins={revision};
 const evidenceSha256=createHash('sha256').update(canonicalPin({id,value:o.value,source:o.source,observedAt:o.observedAt,pins})).digest('hex');
 return {...o,pinAttestation:{authenticated:true,complete:true,checkedAt:now,evidencePins:pins,currentPins:pins,evidenceSha256}};
}
const repoName=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(x);
// Trusted existing collectors only; no new operational authorization.
export function createIntegratedSnapshotCollector({reader,publicRepositories,installation,comparison,operating,resources,installationEvidence}={}){
 if(typeof reader?.repositorySnapshot!=='function'||!Array.isArray(publicRepositories)||!publicRepositories.length||!publicRepositories.every(repoName))throw Error('INTEGRATION_POLICY');
 const allowed=new Set(publicRepositories);
 return Object.freeze({comparisonMetrics:()=>comparison?.metrics?.()??null,async collect({now,maxAgeMs,previous=null}={}){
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
  if(complete)for(const id of [26,27])if(observations[id])observations[id]=attestDocument(id,observations[id],snapshot,now);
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
export function createRepositorySnapshotCollector({token,repositories,fetchImpl=fetch,officialResultLocator,controllerInventoryReader,controllerInventoryLocator,coreInventoryReader,coreInventoryLocator,writerAExecutionLocator,writerBExecutionLocator,createOperatingCollector,evidenceStore}={}){
 const publicPolicy=repositories.filter(p=>p.private===false);
 const identityUrls=new Set(publicPolicy.map(p=>'https://api.github.com/repos/'+p.name+'/'));
 const publicFetch=(url,options)=>fetchImpl(identityUrls.has(url)?url.slice(0,-1):url,options);
 const reader=createRepositoryReader({token,repositories:publicPolicy,fetchImpl:publicFetch});
 if(controllerInventoryReader!==undefined&&controllerInventoryLocator!==undefined)throw Error('CONTROLLER_SOURCE_CONFLICT');
 if(coreInventoryReader!==undefined&&coreInventoryLocator!==undefined)throw Error('CORE_SOURCE_CONFLICT');
 if(coreInventoryLocator===true)coreInventoryReader=createOfficialCoreResultLocator({reader});
 for(const locator of [writerAExecutionLocator,writerBExecutionLocator])if(locator!==undefined&&locator!==true&&typeof locator!=='function')throw Error('WRITER_EXECUTION_AUTHORITY_REQUIRED');
 if(writerAExecutionLocator===true)writerAExecutionLocator=createOfficialWriterExecutionLocator({reader,component:'WriterA'});
 if(writerBExecutionLocator===true)writerBExecutionLocator=createOfficialWriterExecutionLocator({reader,component:'WriterB'});
 const writerA=typeof writerAExecutionLocator==='function'?createOfficialWriterExecutionReader({reader,locate:writerAExecutionLocator,component:'WriterA'}):null;
 const writerB=typeof writerBExecutionLocator==='function'?createOfficialWriterExecutionReader({reader,locate:writerBExecutionLocator,component:'WriterB'}):null;
 if(officialResultLocator===true)officialResultLocator=createOfficialResultLocator({reader});
 const inventoryReader=typeof controllerInventoryReader==='function'?controllerInventoryReader:(typeof controllerInventoryLocator==='function'||controllerInventoryLocator===true)?createOfficialControllerInventoryReader({reader,locate:controllerInventoryLocator===true?createControllerInventoryLocator({reader}):controllerInventoryLocator}):undefined;
 const operating=typeof createOperatingCollector==='function'?createOperatingCollector({inventoryReader,reader}):undefined;
 return createIntegratedSnapshotCollector({reader,operating,publicRepositories:publicPolicy.map(p=>p.name),resources:createSharedResourceCollector({reader}),comparison:createSharedOpsComparisonCollector({token,repositories:publicPolicy,fetchImpl:publicFetch,evidenceStore}),installation:createInstallationCollector({publicRepositories:publicPolicy.map(p=>p.name),providers:{...(typeof inventoryReader==='function'?{Controller:async(context)=>projectControllerInventory(await inventoryReader(context))}:{}),...(typeof coreInventoryReader==='function'?{Core:async(context)=>projectCoreInventory(await coreInventoryReader(context))}:{}),...(writerA?{WriterA:writerA}:{}),...(writerB?{WriterB:writerB}:{})}}),installationEvidence:typeof officialResultLocator==='function'&&publicPolicy.some(p=>p.name==='ansqhd5774-Choi/zgmini-pc-control')?createOfficialInstallationEvidenceReader({reader,repository:'ansqhd5774-Choi/zgmini-pc-control',locate:officialResultLocator}):undefined});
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
   if(ref?.historicalOnly===true||ref?.latestVerified!==true||ref.authenticated!==true||ref.publicationAllowed!==true||ref.revision!==pin[repository]||!/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(ref.requestId??''))return {};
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

// Read-only Writer execution lane evidence at a fixed public Main commit.
// The protected locator establishes latest-result completeness and publication authority;
// this reader independently verifies owner, comment, Git blob and execution bindings.
const repository='ansqhd5774-Choi/zgmini-pc-control',ownerId=327938088;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
const blob=b=>digest(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const validPath=p=>typeof p==='string'&&/^results\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/.test(p);
const requestId=x=>typeof x==='string'&&/^[a-z0-9-]{8,96}$/.test(x);
// This function never performs a job, installation, replay or mutation.
export function createOfficialWriterExecutionReader({reader,locate,component}={}){
 if(!['WriterA','WriterB'].includes(component)||typeof locate!=='function'||typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('WRITER_LANE_POLICY');
 return async function read({snapshot,now,maxAgeMs}={}){
  try{
   if(!sha(snapshot?.[repository])||!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
   const ref=await locate({component,repository,snapshot,now,maxAgeMs,get:(path,params)=>reader.get(repository,path,params)});
   if(ref?.latestVerified!==true||ref.authenticated!==true||ref.publicationAllowed!==true||ref.component!==component||
      ref.repository!==repository||ref.revision!==snapshot[repository]||!Number.isSafeInteger(ref.issueNumber)||ref.issueNumber<1||
      !Number.isSafeInteger(ref.commentId)||ref.commentId<1||!validPath(ref.path)||!requestId(ref.requestId)||
      !hash(ref.evidenceSha256)||!iso(ref.observedAt)||Date.parse(ref.observedAt)>Date.parse(now)||
      Date.parse(now)-Date.parse(ref.observedAt)>maxAgeMs)return null;
   const [issue,comment,file]=await Promise.all([
    reader.get(repository,'issues/'+ref.issueNumber),
    reader.get(repository,'issues/comments/'+ref.commentId),
    reader.snapshotFile(snapshot,repository,ref.path)
   ]);
   const q=issue?.data,c=comment?.data,f=file;
   if(q?.number!==ref.issueNumber||q.pull_request||q.user?.id!==ownerId||q.user?.login!=='ansqhd5774-Choi'||
      !Array.isArray(q.labels)||!q.labels.some(l=>l.name===(component==='WriterA'?'pc-job':'pc-independent'))||
      c?.id!==ref.commentId||c.user?.id!==(component==='WriterA'?41898282:ownerId)||
      c.user?.login!==(component==='WriterA'?'github-actions[bot]':'ansqhd5774-Choi')||
      c.issue_url!=='https://api.github.com/repos/'+repository+'/issues/'+ref.issueNumber||
      !Number.isFinite(Date.parse(c.created_at))||Date.parse(c.created_at)<Date.parse(ref.observedAt)||Date.parse(c.created_at)>Date.parse(now)||
      typeof c.body!=='string'||Buffer.byteLength(c.body)>65536||
      f?.revision!==snapshot[repository]||!Buffer.isBuffer(f.bytes)||blob(f.bytes)!==f.blobSha||
      digest(f.bytes)!==ref.evidenceSha256)return null;
   const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(f.bytes));
   const request=JSON.parse(q.body);
   if(request?.requestId!==ref.requestId)return null;
   let executionSha,observedAt;
   if(component==='WriterA'){
    if(q.title!=='pc-job'||request.schema!=='ZGMINI_PC_JOB_V1'||request.operation!=='writer-install-preimage-readonly'||
       request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='main'||!sha(request.sourceSha)||
       !hash(request.preimageManifestSha256)||result.schema!=='ZGMINI_PC_RESULT_V1'||result.status!=='PASS'||
       result.operation!==request.operation||result.sourceRepository!==request.sourceRepository||
       result.sourceBranch!==request.sourceBranch||result.requestedSourceSha!==request.sourceSha||
       result.reused===true||result.requestId!==ref.requestId||!sha(result.actualExecutionSha)||
       result.controlSourceSha!==result.actualExecutionSha||result.operationalWrites!==0||
       result.result?.runtimeSourceVerified!==true||!iso(result.result?.observedAt))return null;
    executionSha=result.actualExecutionSha;observedAt=result.result.observedAt;
    // The official CI bot publishes the run/attempt/seat marker and pinned JSON/TXT.
    const match=/^run-([1-9][0-9]*)-([1-9][0-9]*)-seat-([1-6])$/.exec(result.jobId??'');
    if(!match||ref.path!=='results/'+match[1]+'-'+match[2]+'-seat-'+match[3]+'.json'||
       !c.body.startsWith('<!-- zgmini-pc-result:'+match[1]+':'+match[2]+':'+match[3]+' -->\n')||
       !c.body.includes('https://github.com/'+repository+'/blob/main/'+ref.path)||
       !c.body.includes('https://github.com/'+repository+'/blob/main/'+ref.path.replace(/\\.json$/,'.txt')))return null;
   }else{
    const i=result.writerExecutionIdentity;
    if(q.title!=='pc-writer-source-install'||request.schema!=='ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1'||
       request.operation!=='pc-writer-source-install'||request.controlRepository!==repository||
       ref.path!=='results/maintenance-'+ref.requestId+'.json'||
       result.schema!=='ZGMINI_PC_MAINTENANCE_RESULT_V1'||
       result.status!=='SUCCEEDED'||!['WRITER_B_INSTALLED_VERIFIED','WRITER_NATIVE_CORE_REGISTERED'].includes(result.writerStatus)||
       result.requestId!==ref.requestId||result.reused===true||result.automaticRetryAllowed!==false||
       request.effectSha256!==result.writerEffectSha256||!hash(result.writerEffectSha256)||
       !hash(result.writerManifestSha256)||!sha(result.writerSourceSha)||
       i?.schema!=='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'||i.requestId!==result.requestId||
       i.effectSha256!==result.writerEffectSha256||i.lane!=='WriterB'||i.executionRepository!==repository||
       i.executionRoute!=='INDEPENDENT_MAINTENANCE_RECEIVER'||i.executionVerified!==true||
       !sha(i.executionSha)||!hash(i.installedManifestSha256)||!iso(i.observedAt)||!hash(i.evidenceSha256))return null;
    const {evidenceSha256,...proof}=i;
    if(digest(Buffer.from(JSON.stringify(proof)))!==evidenceSha256)return null;
    executionSha=i.executionSha;observedAt=i.observedAt;
    const lines=c.body.split(/\r?\n/);
    if(lines[0]!=='<!-- zgmini-pc-maintenance-result:'+ref.requestId+' -->'||
       !lines.includes('REQUEST_ID: '+ref.requestId)||!lines.includes('STATUS: SUCCEEDED')||
       !lines.includes('WRITER_EFFECT_SHA256: '+result.writerEffectSha256)||
       !lines.includes('WRITER_MANIFEST_SHA256: '+result.writerManifestSha256)||
       !lines.includes('WRITER_SOURCE_SHA: '+result.writerSourceSha)||
       !lines.includes('WRITER_EXECUTION_IDENTITY: '+JSON.stringify(i))||
       !lines.includes('RESULT_JSON: '+ref.path))return null;
   }
   if(observedAt!==ref.observedAt||Date.parse(observedAt)>Date.parse(now)||
      Date.parse(now)-Date.parse(observedAt)>maxAgeMs)return null;
   return {component,repository,scope:'LANE_EXECUTION',lane:component,
    executionVerified:true,executionSha,observedAt,evidenceSha256:ref.evidenceSha256,
    authenticated:true,publicationAllowed:true};
  }catch{return null;}
 };
}
