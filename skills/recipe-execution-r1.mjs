// #6869: execution coordinator, not an authorization or dispatch layer.
// Adapters are supplied by the existing authorized caller, never loaded from recipes.
import {createHash} from 'node:crypto';

const own=(o,k)=>Object.hasOwn(o,k);
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
function canonical(v){
 if(Array.isArray(v))return v.map(canonical);
 if(object(v))return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
 if(v===null||['string','boolean'].includes(typeof v)||(typeof v==='number'&&Number.isFinite(v)))return v;
 throw Error('NON_JSON_VALUE');
}
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(v);
const errors=new Set(['TRANSPORT_ERROR','INPUT_FORMAT_ERROR','LOGIC_OR_ENV_ERROR','POLICY_BLOCKED']);
const clone=v=>JSON.parse(JSON.stringify(canonical(v)));
function validate({recipe,index,adapters,inputs}){
 if(recipe?.schema!=='ZGMINI_SHARED_SKILL_EXECUTION_R1'||!validId(recipe.id)||!Array.isArray(recipe.steps)||!recipe.steps.length||recipe.steps.length>32||!object(inputs)||!object(adapters))throw Error('INVALID_PLAN');
 const skills=new Map(index.skills.map(s=>[s.id,s]));
 if(skills.size!==index.skills.length)throw Error('DUPLICATE_SKILL');
 const steps=new Map();
 for(const s of recipe.steps){
  const k=skills.get(s.skillId),a=own(adapters,s.skillId)?adapters[s.skillId]:null;
  if(!validId(s.stepId)||steps.has(s.stepId)||!k||!a||typeof a.run!=='function'||!Array.isArray(s.dependsOn)||new Set(s.dependsOn).size!==s.dependsOn.length||!object(s.bindings)||!Array.isArray(s.keyOutput)||!s.keyOutput.length||new Set(s.keyOutput).size!==s.keyOutput.length||s.keyOutput.some(x=>!validId(x)))throw Error('INVALID_STEP');
  if(k.verification.status!=='PROD_VERIFIED'||k.effectClass!=='READ_ONLY'||a.effectClass!=='READ_ONLY'||k.requiresApproval!==false)throw Error('INELIGIBLE_SKILL');
  if(s.parallel===true&&(k.idempotent!==true||a.parallelSafe!==true))throw Error('PARALLEL_UNVERIFIED');
  steps.set(s.stepId,s);
 }
 for(const s of steps.values()){
  if(s.dependsOn.some(d=>!steps.has(d)||d===s.stepId))throw Error('INVALID_DEPENDENCY');
  for(const [k,b] of Object.entries(s.bindings)){
   if(!validId(k)||!object(b)||typeof b.key!=='string'||(b.from==='input'?!own(inputs,b.key):!s.dependsOn.includes(b.from)||!steps.get(b.from).keyOutput.includes(b.key)))throw Error('INVALID_BINDING');
  }
 }
 const done=new Set();
 while(done.size<steps.size){
  const ready=[...steps.values()].filter(s=>!done.has(s.stepId)&&s.dependsOn.every(d=>done.has(d)));
  if(!ready.length)throw Error('DEPENDENCY_CYCLE');
  ready.forEach(s=>done.add(s.stepId));
 }
 return steps;
}
const keyFor=(s,args)=>hash({step:s,args});
export async function executeRecipe({recipe,index,inputs,adapters,checkpoint=null,save=async()=>{},maxParallel=2}){
 const started=Date.now(),steps=validate({recipe,index,adapters,inputs});
 if(!Number.isInteger(maxParallel)||maxParallel<1||maxParallel>4||typeof save!=='function')throw Error('INVALID_EXECUTION_OPTIONS');
 const identity=hash({recipe,index,inputs});
 if(checkpoint!==null&&(checkpoint.schema!=='ZGMINI_SHARED_SKILL_CHECKPOINT_R1'||checkpoint.identity!==identity||!object(checkpoint.steps)))throw Error('CHECKPOINT_IDENTITY_MISMATCH');
 const state={schema:'ZGMINI_SHARED_SKILL_CHECKPOINT_R1',identity,steps:Object.create(null)};
 const prior=checkpoint?.steps??{};
 if(Object.keys(prior).some(k=>!steps.has(k)))throw Error('CHECKPOINT_UNKNOWN_STEP');
 const metrics={executed:0,reused:0,retries:0,adapterCalls:0,parallelBatches:0};
 const pending=new Set(steps.keys());
 while(pending.size){
  const ready=[...pending].map(k=>steps.get(k)).filter(s=>s.dependsOn.every(d=>!pending.has(d)));
  const runnable=ready.filter(s=>s.dependsOn.every(d=>state.steps[d].status==='PASS'));
  for(const s of ready.filter(s=>!runnable.includes(s))){
   state.steps[s.stepId]={stepId:s.stepId,skillId:s.skillId,status:'BLOCKED_DEPENDENCY',keyOutput:{}};
   pending.delete(s.stepId);
  }
  if(!runnable.length){await save(clone(state));continue;}
  const first=runnable[0];
  const batch=first.parallel===true?runnable.filter(s=>s.parallel===true).slice(0,maxParallel):[first];
  if(batch.length>1)metrics.parallelBatches++;
  const results=await Promise.all(batch.map(async s=>{
   const args=Object.fromEntries(Object.entries(s.bindings).map(([k,b])=>[k,b.from==='input'?inputs[b.key]:state.steps[b.from].keyOutput[b.key]]));
   const inputHash=keyFor(s,args),old=prior[s.stepId],a=adapters[s.skillId];
   if(old?.status==='PASS'&&old.inputHash===inputHash&&old.skillId===s.skillId&&old.stepId===s.stepId&&object(old.keyOutput)&&s.keyOutput.every(k=>own(old.keyOutput,k))&&typeof a.reuse==='function'&&await a.reuse(clone(old),clone(args))===true){
    metrics.reused++;return clone(old);
   }
   metrics.executed++;
   let result;
   const skill=index.skills.find(k=>k.id===s.skillId);
   const retry=skill.idempotent===true&&skill.failureRecovery?.maxRetries>=1&&skill.failureRecovery?.retryableErrors?.includes('TRANSPORT_ERROR');
   for(let attempt=0;attempt<2;attempt++){
    metrics.adapterCalls++;
    try{result=await a.run(clone(args));}catch{result={status:'FAIL',failureClass:'LOGIC_OR_ENV_ERROR'};}
    if(result?.status==='PASS'||result?.failureClass!=='TRANSPORT_ERROR'||!retry||attempt===1)break;
    metrics.retries++;
   }
   const ok=result?.status==='PASS'&&object(result.keyOutput)&&s.keyOutput.every(k=>own(result.keyOutput,k));
   return {stepId:s.stepId,skillId:s.skillId,inputHash,status:ok?'PASS':'FAIL',
    keyOutput:ok?clone(Object.fromEntries(s.keyOutput.map(k=>[k,result.keyOutput[k]]))):{},
    ...(ok?{}:{failureClass:errors.has(result?.failureClass)?result.failureClass:'LOGIC_OR_ENV_ERROR'})};
  }));
  for(const row of results){state.steps[row.stepId]=row;pending.delete(row.stepId);}
  await save(clone(state));
 }
 return {status:Object.values(state.steps).every(s=>s.status==='PASS')?'PASS':'INCOMPLETE',checkpoint:clone(state),metrics:{...metrics,elapsedMs:Date.now()-started},operationalWrites:0};
}
