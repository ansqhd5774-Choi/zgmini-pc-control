import {createOperatingStateCollector} from './shared-ops-operating-state-collector.mjs';
const lockKeys=['writer-source','controller-install','pc-job-heavy-memory','result-upload'];
const scopes=['protection','integrity','compatibility','installation','recovery','incidents','restrictions'];
// Existing protected owner supplies authenticated current ledger projections and
// selects exact official requests. No request creation, execution or fallback.
export function createOperatingStateSources({officialReader,authority,publicKeys}={}){
 if(typeof officialReader?.read!=='function'||typeof authority?.selectRequest!=='function'||typeof authority?.authenticateOperation!=='function'||typeof authority?.readLedger!=='function'||typeof authority?.authenticateLedger!=='function')throw Error('STATE_SOURCE_AUTHORITY');
 const readers=Object.fromEntries(scopes.map(scope=>[scope,()=>authority.readLedger(scope)]));
 async function operation(name){
  const q=await authority.selectRequest(name);
  if(!q||!['GENERAL_RETAINED','GENERAL_PAGED','INDEPENDENT_A'].includes(q.route))return null;
  if(q.operation!==undefined&&q.operation!==name)return null;
  const result=await officialReader.read(q);
  if(result?.schema!=='ZGMINI_SHARED_OFFICIAL_RESULT_V1'||result.route!==q.route||result.issueNumber!==q.issueNumber||result.executionStatus!=='PASS'||result.transferStatus!=='VERIFIED'||result.evidenceStatus!=='COMPLETE')return null;
  const proof=await authority.authenticateOperation(name,q,result);
  if(proof?.authenticated!==true||proof.publicationAllowed!==true||proof.operation!==name||proof.evidenceSha256!==result.evidenceSha256)return null;
  return {proof,result};
 }
 readers.locks=()=>operation('shared-resource-release-readonly');
 readers.availability=()=>operation('process-service-task-inventory-readonly');
 async function authenticate(scope,raw){
  if(scopes.includes(scope))return authority.authenticateLedger(scope,raw);
  if(!raw)return null;
  const {proof,result}=raw;
  // Owner authenticates the exact returned value, including operation binding.
  const v=proof.value;
  const base={scope,authenticated:true,complete:true,publicationAllowed:true,evidenceSha256:result.evidenceSha256};
  if(scope==='locks'){
   if(v?.status!=='PASS'||v.code!=='SHARED_RESOURCE_READONLY_SNAPSHOT'||v.sampleCount!==2||v.operationalWrites!==0||!v.resources||Object.keys(v.resources).length!==4||!lockKeys.every(k=>Object.hasOwn(v.resources,k)))return null;
   return {...base,observedAt:v.observedAt,rows:lockKeys.map(key=>({key,state:v.resources[key]?.state==='OBSERVED_BUSY'?'LOCKED':'UNKNOWN'}))};
  }
  if(v?.status!=='PASS'||v.code!=='SERVICE_TASK_INVENTORY_COLLECTED'||v.operationalWrites!==0||!v.snapshot)return null;
  const snap=v.snapshot;
  // Inventory visibility is not service health. Missing/truncated rows never imply outage.
  const at=Date.parse(snap.observedAtUtc);
  if(!Number.isFinite(at))return null;
  return {...base,observedAt:new Date(at).toISOString(),rows:publicKeys.availability.map(key=>({key,state:'UNKNOWN'}))};
 }
 return createOperatingStateCollector({readers,authenticate,publicKeys:{...publicKeys,locks:lockKeys}});
}
