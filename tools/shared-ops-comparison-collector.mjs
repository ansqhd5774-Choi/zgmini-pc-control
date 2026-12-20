import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {normalizeComparison} from './shared-ops-comparison.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const unknown=()=>normalizeComparison();
export function createSharedOpsComparisonCollector({token,repositories,fetchImpl=fetch,evidenceStore}={}){
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 // Only the trusted policy may authorize public disclosure of repository metadata.
 const allowed=new Set(repositories.filter(p=>p.private===false&&p.publishComparison===true).map(p=>p.name));
 // Retain only complete comparisons produced by this authenticated reader.
 const retained=new Map();
 const metrics={compareRequests:0,treeRequests:0,retainedHits:0,cycleHits:0,artifactHits:0};
 const get=(repository,path,query)=>{metrics[path.startsWith('compare/')?'compareRequests':'treeRequests']++;return reader.get(repository,path,query);};
 return Object.freeze({metrics:()=>({...metrics}),async collect({installations,snapshot}={}){
  if(!Array.isArray(installations)||installations.length>32)throw Error('INSTALLATIONS_INVALID');
  const names=new Set();
  for(const i of installations){if(!/^[A-Za-z0-9_-]{1,64}$/.test(i?.component??'')||names.has(i.component))throw Error('COMPONENT_INVALID');names.add(i.component);}
  const revisions=snapshot??await reader.repositorySnapshot();
  if(!revisions||!Object.values(revisions).every(sha))throw Error('SNAPSHOT_INVALID');
  const cache=new Map(),results=Object.create(null);
  for(const i of installations){
   const {component,repository,installed}=i;
   if(!allowed.has(repository)||!Object.hasOwn(revisions,repository)||i.authenticated!==true||i.comparable!==true||!sha(installed)){results[component]=unknown();continue;}
   const main=revisions[repository],input={repository,main,installed,comparable:true};
   if(main===installed){results[component]=normalizeComparison(input);continue;}
   const key=repository+':'+installed+':'+main;
   if(retained.has(key)){metrics.retainedHits++;results[component]=structuredClone(retained.get(key));continue;}
   if(cache.has(key))metrics.cycleHits++;
   if(!cache.has(key))cache.set(key,(async()=>{
    try{
     const path='compare/'+installed+'...'+main;
     const first=await get(repository,path,{per_page:100,page:1});
     const data=first.data,total=data.total_commits;
     if(!Number.isSafeInteger(total)||total<0||total>5000||total!==data.ahead_by)return unknown();
     const pages=Math.max(1,Math.ceil(total/100)),seen=new Set();
     if(evidenceStore&&pages>=10&&data.status==='ahead'&&data.base_commit?.sha===installed&&data.merge_base_commit?.sha===installed&&data.behind_by===0){
      try{
       const recovered=await evidenceStore.load(input);
       if(recovered?.identity==='DIFFERENT'&&recovered.lineage==='MAIN_AHEAD'&&recovered.pendingCommits===total&&Array.isArray(recovered.changedFiles)){
        metrics.artifactHits++;return recovered;
       }
      }catch{/* Continue direct comparison. */}
     }
     for(let page=1;page<=pages;page++){
      const {data:d,link}=page===1?first:await get(repository,path,{per_page:100,page});
      if(d.total_commits!==total||d.ahead_by!==data.ahead_by||d.behind_by!==data.behind_by||d.status!==data.status||d.base_commit?.sha!==data.base_commit?.sha||d.merge_base_commit?.sha!==data.merge_base_commit?.sha)return unknown();
      if(!Array.isArray(d.commits)||d.commits.length!==Math.min(100,Math.max(0,total-(page-1)*100)))return unknown();
      for(const c of d.commits){if(!sha(c?.sha)||seen.has(c.sha))return unknown();seen.add(c.sha);}
      if(Boolean(link&&link.includes('rel="next"'))!==(page<pages))return unknown();
      if(page===pages&&total>0&&d.commits.at(-1)?.sha!==main)return unknown();
     }
     if(seen.size!==total)return unknown();
     const result=normalizeComparison({...input,response:data,filesComplete:Array.isArray(data.files)&&data.files.length<300});
     // Compare API caps files at 300; use complete immutable trees for net changed paths.
     if(result.lineage==='MAIN_AHEAD'&&result.changedFiles===null){
      try{
       const readTree=async revision=>{
        const {data:c}=await get(repository,'git/commits/'+revision);
        if(c.sha!==revision||!sha(c.tree?.sha))throw Error('COMMIT_PIN');
        const {data:t}=await get(repository,'git/trees/'+c.tree.sha,{recursive:1});
        if(t.sha!==c.tree.sha||t.truncated!==false||!Array.isArray(t.tree)||t.tree.length>100000)throw Error('TREE_INCOMPLETE');
        const entries=new Map();
        for(const e of t.tree){
         if(typeof e.path!=='string'||!e.path||entries.has(e.path)||!sha(e.sha)||!['blob','tree','commit'].includes(e.type)||typeof e.mode!=='string')throw Error('TREE_ENTRY');
         entries.set(e.path,e);
        }
        return new Map([...entries].filter(([,e])=>e.type!=='tree').map(([p,e])=>[p,e.type+':'+e.mode+':'+e.sha]));
       };
       const before=await readTree(installed),after=await readTree(main);
       result.changedFiles=[...new Set([...before.keys(),...after.keys()])].filter(p=>before.get(p)!==after.get(p)).sort();
      }catch{/* Preserve verified lineage and count; file list remains unknown. */}
     }
     return result;
    }catch{return unknown();}
   })());
   results[component]=await cache.get(key);
   const v=results[component];
   if(v.lineage==='MAIN_AHEAD'&&Number.isSafeInteger(v.pendingCommits)&&Array.isArray(v.changedFiles)){
    retained.set(key,structuredClone(v));
    try{if(v.pendingCommits>900)await evidenceStore?.save(input,v);}catch{/* Evidence persistence is optional. */}
    if(retained.size>128)retained.delete(retained.keys().next().value);
   }
  }
  return {results,main:Object.fromEntries(Object.entries(revisions).filter(([r])=>allowed.has(r)))};
 }});
}
