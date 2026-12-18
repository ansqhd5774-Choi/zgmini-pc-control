import {monitorCoverage} from './7057-monitor-coverage.mjs';
import {evaluateMonitorCycle} from './7057-monitor-cycle.mjs';
import {readVerifiedMonitorLedger} from './7057-monitor-ledger-plan.mjs';

// Transport adapter must authenticate the repository, pin the snapshot, and supply
// actual cursor/terminal/count evidence. This module never writes or sends alerts.
export async function collectMonitorScope(name, readPage, maxPages=100) {
 const result={name,ok:false,total:null,terminalVerified:false,evidenceComplete:false,pages:[]};
 let cursor=null;const seen=new Set();
 if(!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>1000)return result;
 try {
  for(let i=0;i<maxPages;i++){
   if(seen.has(cursor))return result;seen.add(cursor);
   const p=await readPage(name,cursor);
   if(!p||p.cursor!==cursor||!Array.isArray(p.ids)||!Number.isSafeInteger(p.total)||p.total<0||p.evidenceComplete!==true)return result;
   if(i&&result.total!==p.total)return result;
   result.total=p.total;result.pages.push({cursor,nextCursor:p.nextCursor,ids:p.ids});
   if(p.nextCursor===null){result.ok=true;result.terminalVerified=p.terminalVerified===true;result.evidenceComplete=true;return result;}
   if(typeof p.nextCursor!=='string'||!p.nextCursor)return result;
   cursor=p.nextCursor;
  }
 }catch{return result;}
 return result;
}
export async function observeMonitorRuntime({required,readPage,readInventory,readCandidates,maxPages,verifyReceipt,readRequestIdentity}={}){
 const incomplete=reason=>({observation:'INCOMPLETE',reason,candidates:[]});
 if(!Array.isArray(required)||!required.includes('requests')||!required.length||new Set(required).size!==required.length||required.some(x=>typeof x!=='string'||!x))return incomplete('INVALID_SCOPE');
 const observed=await Promise.all(required.map(name=>collectMonitorScope(name,readPage,maxPages)));
 const coverage=monitorCoverage(required,observed);
 if(!coverage.coverageComplete)return {...incomplete('COVERAGE_INCOMPLETE'),coverage};
 try{
  const snapshot=await readInventory();
  const inventory=readVerifiedMonitorLedger({...snapshot,verifyReceipt});
  if(!inventory.durableVerified)return incomplete('DEDUP_STATE_UNAVAILABLE');
  const batch=await readCandidates(observed);
  if(batch?.complete!==true||!Array.isArray(batch.items))return incomplete('CANDIDATES_INCOMPLETE');
  const expectedIds=new Map();
  for(const issueId of observed.find(x=>x.name==='requests').pages.flatMap(p=>p.ids)){
   if(!/^[1-9][0-9]*$/.test(issueId)||typeof readRequestIdentity!=='function')return incomplete('REQUEST_IDENTITY_UNVERIFIED');
   const identity=await readRequestIdentity(issueId);
   if(identity?.issueId!==issueId||typeof identity.requestId!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(identity.requestId)||! /^[a-f0-9]{40}$/.test(identity.sourceSha??'')||expectedIds.has(identity.requestId))return incomplete('REQUEST_IDENTITY_UNVERIFIED');
   expectedIds.set(identity.requestId,identity.sourceSha);
  }
  const ids=new Set();
  const candidates=[];
  for(const item of batch.items){
   const id=item?.expectedExecution?.requestId;
   if(typeof id!=='string'||!id||ids.has(id))return incomplete('CANDIDATE_IDENTITY_CONFLICT');
   if(!expectedIds.has(id))return incomplete('CANDIDATE_SCOPE_MISMATCH');
   if(item.expectedExecution.sourceSha!==expectedIds.get(id))return incomplete('REQUEST_SOURCE_MISMATCH');
   ids.add(id);
   // A candidate cannot self-declare that it is old; only verified inventory may suppress it.
   const result=evaluateMonitorCycle({...item,newResult:true,required,observed,inventory});
   candidates.push({requestId:id,observation:result.observation,newCandidate:result.newCandidate,dedup:result.dedup});
  }
  if(ids.size!==expectedIds.size)return incomplete('CANDIDATE_SCOPE_MISMATCH');
  const observation=candidates.some(x=>x.observation==='INCOMPLETE')?'INCOMPLETE':candidates.some(x=>x.observation==='FAILED')?'FAILED':candidates.some(x=>x.observation==='BLOCKED')?'BLOCKED':candidates.some(x=>x.observation==='PASS')?'PASS':candidates.some(x=>x.observation==='RUNNING')?'RUNNING':candidates.every(x=>x.observation==='NO_UPDATE')?'NO_UPDATE':'INCOMPLETE';
  return {observation,coverage,candidates};
 }catch{return incomplete('TRANSPORT_OR_EVIDENCE_FAILED');}
}

// GitHub-backed observation entrypoint. Historical ledger evidence remains
// independently pinned; only new candidate files use this cycle's snapshot.
export async function observeGithubMonitorRuntime({reader,readCandidates,...options}={}){
 const incomplete=()=>({observation:'INCOMPLETE',reason:'REPOSITORY_SNAPSHOT_UNAVAILABLE',candidates:[]});
 if(typeof reader?.repositorySnapshot!=='function'||typeof reader?.snapshotFile!=='function'||typeof readCandidates!=='function')return incomplete();
 let revisions;
 try{
  const resolved=await reader.repositorySnapshot();
  const control='ansqhd5774-Choi/zgmini-pc-control',priv='ansqhd5774-Choi/zgmini-private-results';
  if(![control,priv].every(repo=>Object.hasOwn(resolved??{},repo)&&/^[a-f0-9]{40}$/.test(resolved[repo])))return incomplete();
  revisions=Object.freeze({[control]:resolved[control],[priv]:resolved[priv]});
 }catch{return incomplete();}
 const readFile=async(repo,path)=>{
  if(!Object.hasOwn(revisions,repo))throw Error('SNAPSHOT_REPOSITORY');
  const file=await reader.snapshotFile(revisions,repo,path);
  if(file?.revision!==revisions[repo])throw Error('SNAPSHOT_REVISION_MISMATCH');
  return file;
 };
 const result=await observeMonitorRuntime({...options,readRequestIdentity:id=>reader.requestIdentity(id),readCandidates:observed=>readCandidates(observed,{revisions,readFile})});
 return {...result,revisions};
}
