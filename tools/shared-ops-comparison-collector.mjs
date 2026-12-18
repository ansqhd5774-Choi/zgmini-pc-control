import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {normalizeComparison} from './shared-ops-comparison.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const unknown=()=>normalizeComparison();
export function createSharedOpsComparisonCollector({token,repositories,fetchImpl=fetch}={}){
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 // Only the trusted policy may authorize public disclosure of repository metadata.
 const allowed=new Set(repositories.filter(p=>p.private===false&&p.publishComparison===true).map(p=>p.name));
 return Object.freeze({async collect({installations}={}){
  if(!Array.isArray(installations)||installations.length>32)throw Error('INSTALLATIONS_INVALID');
  const names=new Set();
  for(const i of installations){if(!/^[A-Za-z0-9_-]{1,64}$/.test(i?.component??'')||names.has(i.component))throw Error('COMPONENT_INVALID');names.add(i.component);}
  const revisions=await reader.repositorySnapshot();
  const cache=new Map(),results=Object.create(null);
  for(const i of installations){
   const {component,repository,installed}=i;
   if(!allowed.has(repository)||!Object.hasOwn(revisions,repository)||i.authenticated!==true||i.comparable!==true||!sha(installed)){results[component]=unknown();continue;}
   const main=revisions[repository],input={repository,main,installed,comparable:true};
   if(main===installed){results[component]=normalizeComparison(input);continue;}
   const key=repository+':'+installed+':'+main;
   if(!cache.has(key))cache.set(key,(async()=>{
    try{
     const {data,link}=await reader.get(repository,'compare/'+installed+'...'+main,{per_page:100,page:1});
     // GitHub compare files are returned only on page one, capped at 300.
     // Validate head when present; a paginated response may not include it.
     if(!Array.isArray(data.commits)||!Number.isSafeInteger(data.total_commits)||data.total_commits!==data.ahead_by||data.commits.length!==Math.min(100,data.total_commits)||data.commits.some(c=>!sha(c?.sha))||new Set(data.commits.map(c=>c.sha)).size!==data.commits.length)return unknown();
     if(data.total_commits<=100&&data.ahead_by>0&&data.commits.at(-1)?.sha!==main)return unknown();
     if(data.total_commits>100)return unknown(); // Full head binding requires additional pagination.
     if(link&&link.includes('rel="next"'))return unknown();
     return normalizeComparison({...input,response:data,filesComplete:Array.isArray(data.files)&&data.files.length<300});
    }catch{return unknown();}
   })());
   results[component]=await cache.get(key);
  }
  return {results,main:Object.fromEntries(Object.entries(revisions).filter(([r])=>allowed.has(r)))};
 }});
}
