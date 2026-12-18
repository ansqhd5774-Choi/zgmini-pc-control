import {projectOfficialPostcheckResult} from './shared-ops-official-results.mjs';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {createSharedResourceCollector} from './shared-ops-resource-collector.mjs';
import {buildSnapshot} from './shared-ops-snapshot.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const components=['Controller','WriterA','WriterB','Core'];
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
   safe(()=>installation.collect({now,maxAgeMs})),
   safe(()=>operating.collect({now,maxAgeMs})),
   complete?safe(()=>resources.collect({snapshot,now,maxAgeMs})):null,
   safe(()=>installationEvidence?.collect({now,maxAgeMs}))
  ]);
  merge(installed?.observations,5,9);merge(evidence,15,15);
  if(evidence?.postcheck?.latestVerified===true)merge(projectOfficialPostcheckResult(evidence.postcheck),16,16);merge(states,17,25);merge(resource,26,31);
  if(complete&&Array.isArray(installed?.installations)){
   const pins=installed.installations.filter(i=>components.includes(i.component)&&allowed.has(i.repository)&&i.authenticated===true&&sha(i.installed));
   const c=await safe(()=>comparison.collect({installations:pins,snapshot}));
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
export function createRepositorySnapshotCollector({token,repositories,fetchImpl=fetch}={}){
 const publicPolicy=repositories.filter(p=>p.private===false);
 const identityUrls=new Set(publicPolicy.map(p=>'https://api.github.com/repos/'+p.name+'/'));
 const reader=createRepositoryReader({token,repositories:publicPolicy,fetchImpl:(url,options)=>fetchImpl(identityUrls.has(url)?url.slice(0,-1):url,options)});
 return createIntegratedSnapshotCollector({reader,publicRepositories:publicPolicy.map(p=>p.name),resources:createSharedResourceCollector({reader})});
}
