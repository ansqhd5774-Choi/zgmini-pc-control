import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {verifyProcessInventoryCompletion} from '../controller/issue-lifecycle-process-evidence.mjs';
import {runProcessInventoryLifecycle,backfillProcessInventoryLifecycle,REPO} from '../tools/development-lifecycle.mjs';

const owner=327938088,bot=41898282,runId='46710538596';
const request={schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',
 operation:'process-inventory-readonly',requestId:'fixture-exact-cadence',
 role:'operating',probe:'w06-cnn-task-cadence-readonly'};
const issue=()=>({number:5183,state:'open',title:'pc-process-inventory-readonly',
 user:{id:owner,login:'ansqhd5774-Choi'},body:JSON.stringify(request)});
const run=()=>({id:Number(runId),workflow_id:41,name:'ZGMINI Operating PC Process Inventory Readonly',
 event:'issues',head_branch:'main',run_attempt:1,status:'completed',
 conclusion:'success',actor:{id:owner},repository:{id:1442936296,full_name:REPO,owner:{id:owner}}});
const job=()=>({name:'operating-process-snapshot',runner_name:'zgmini-pc-03',
 conclusion:'success',labels:['self-hosted','Windows','X64','zgmini-pc-control']});
const report=()=>({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',
 requestId:request.requestId,issueNumber:5183,runId,attempt:'1',
 observedAtUtc:'2026-12-01T15:56:51.179Z',host:'PC',runnerName:'zgmini-pc-03',
 runnerLabel:'zgmini-pc-control',operationalWrites:0,providerCalls:0,
 d1Writes:0,automaticRetries:0,commandLinesCaptured:false,
 environmentValuesCaptured:false,status:'PASS',code:'W06_TASK_CADENCE_COLLECTED',
 w06TaskCadence:{schema:'ZGMINI_W06_CNN_TASK_CADENCE_A_V1',
 status:'PASS',code:'W06_TASK_CADENCE_COLLECTED',
 tasks:[{name:'ZGMINI-PC-CNN-Minute',infoAvailable:true,unverifiedIntervals:0}]}});
const txt=p=>[
 'schema='+p.schema,'requestId='+p.requestId,'role=operating',
 'runId='+p.runId,'attempt=1','host=PC','runner='+p.runnerName,
 'status='+p.status,'code='+p.code,'observedAtUtc='+p.observedAtUtc,
 'operationalWrites=0','automaticRetries=0',''
].join('\r\n');
const comment=p=>({user:{id:bot,login:'github-actions[bot]'},
 body:'<!-- zgmini-pc-process:'+runId+':operating -->\n'+
 'Process inventory operating: '+p.status+' / '+p.code+
 '; exact result pair results/pc-process-inventory-'+runId+
 '-1-operating.json and results/pc-process-inventory-'+runId+
 '-1-operating.txt verified; operationalWrites=0; retries=0.'});
const fixture=()=>{
 const i=issue(),r=run(),j=job(),p=report();
 return {issue:i,run:r,job:j,comment:comment(p),
 jsonText:JSON.stringify(p),txtText:txt(p),artifactVerified:true};
};
test('exact immutable W06 cadence result can close a completed single observation',()=>{
 const verdict=verifyProcessInventoryCompletion(fixture());
 assert.equal(verdict.closeAuthorized,true);
 assert.equal(verdict.reason,'EXACT_CADENCE_OBSERVATION_VERIFIED');
});
test('maintenance PASS is not a safe auto-close: nested automation may remain partial',()=>{
 const x=fixture(),p=JSON.parse(x.jsonText);
 x.issue.body=JSON.stringify({...request,probe:'maintenance-receiver-readonly'});
 p.code='MAINTENANCE_RECEIVER_STATE_OBSERVED';
 p.maintenanceReceiver={status:'READ_ONLY_OBSERVED',automationState:'PARTIAL_OR_UNVERIFIED'};
 x.jsonText=JSON.stringify(p);x.txtText=txt(p);x.comment=comment(p);
 assert.equal(verifyProcessInventoryCompletion(x).closeAuthorized,false);
});
test('unknown/partial, missing coverage, foreign bot, tampered pair and replay are denied',()=>{
 const cases=[
 x=>{const p=JSON.parse(x.jsonText);p.status='STATE_UNKNOWN';x.jsonText=JSON.stringify(p);},
 x=>{const p=JSON.parse(x.jsonText);p.w06TaskCadence.tasks[0].infoAvailable=false;x.jsonText=JSON.stringify(p);},
 x=>{const p=JSON.parse(x.jsonText);p.w06TaskCadence.tasks[0].unverifiedIntervals=1;x.jsonText=JSON.stringify(p);},
 x=>{x.comment.user.id=1;},
 x=>{x.txtText=x.txtText.replace('operationalWrites=0','operationalWrites=1');},
 x=>{x.run.run_attempt=2;},
 x=>{x.job.runner_name='untrusted-runner';},
 x=>{x.issue.body=JSON.stringify({...request,requestId:'wrong'});},
 x=>{x.artifactVerified=false;},
 x=>{x.issue.state='closed';},
 x=>{x.comment.body+=' added';},
 x=>{x.issue.body=JSON.stringify({...request,probe:'maintenance-full-status-readonly'});}
 ];
 for(const mutate of cases){const x=fixture();mutate(x);
  assert.equal(verifyProcessInventoryCompletion(x).closeAuthorized,false);
 }
});
const blob=bytes=>createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
function remote({tamper=false,rerun=false,unknown=false}={}){
 const x=fixture(),p=JSON.parse(x.jsonText);
 if(unknown){p.status='STATE_UNKNOWN';p.code='W06_TASK_CADENCE_UNVERIFIED';x.jsonText=JSON.stringify(p);x.txtText=txt(p);x.comment=comment(p);}
 let closed=false,writes=0,runReads=0;
 const api=async(route,method='GET')=>{
  if(method==='PATCH'){writes++;closed=true;return {};}
  if(route==='actions/runs/'+runId){
   const z={...x.run};if(rerun&&runReads++>0)z.run_attempt=2;
   return z;
  }
  if(route==='actions/workflows/pc-process-inventory-readonly.yml')return {id:41};
  if(route==='git/ref/heads/main')return {object:{sha:'a'.repeat(40)}};
  if(route==='actions/runs/'+runId+'/jobs?per_page=100')return {jobs:[x.job]};
  if(route.startsWith('contents/')){
   const ext=route.includes('.json?')?'json':'txt';
   const bytes=Buffer.from(ext==='json'?x.jsonText:x.txtText);
   return {encoding:'base64',path:'results/pc-process-inventory-'+runId+'-1-operating.'+ext,
    size:bytes.length,sha:tamper&&ext==='txt'?'0'.repeat(40):blob(bytes),
    content:bytes.toString('base64')};
  }
  if(route==='issues/5183')return {...x.issue,state:closed?'closed':'open',state_reason:closed?'completed':null};
  if(route==='issues/5183/comments?per_page=100&page=1')return [x.comment];
  throw Error('unexpected API route: '+route);
 };
 return {api,writes:()=>writes};
}
test('exact live workflow-run and pinned JSON/TXT close once, without new approval',async()=>{
 const x=remote();const out=await runProcessInventoryLifecycle(runId,x.api);
 assert.equal(out.results[0].closed,true);assert.equal(x.writes(),1);
});
test('uncertain proof or corrupt pinned receipt never triggers remote issue mutation',async()=>{
 for(const opts of [{tamper:true},{rerun:true},{unknown:true}]){
  const x=remote(opts);const out=await runProcessInventoryLifecycle(runId,x.api);
  assert.equal(x.writes(),0);assert.notEqual(out.results?.[0]?.closed,true);
 }
});
test('existing lifecycle workflow listens to process completion, never executes PR payload',()=>{
 const y=readFileSync(new URL('../.github/workflows/development-lifecycle.yml',import.meta.url),'utf8');
 assert.ok(y.includes("'ZGMINI Operating PC Process Inventory Readonly'"));
 assert.ok(y.includes('ref: main'));
 assert.doesNotMatch(y,/pull_request_target:|self-hosted|checkout@\$\{/);
});


test('historical W06 one-off receipt defaults to nonmutating dry-run',async()=>{
 const x=remote();const result=await backfillProcessInventoryLifecycle(5183,x.api);
 assert.equal(result.mode,'DRY_RUN');
 assert.equal(result.results[0].eligible,true);
 assert.equal(result.results[0].reason,'EXACT_HISTORICAL_RECEIPT_ELIGIBLE_DRY_RUN');
 assert.equal(x.writes(),0);
});
test('historical W06 exact proof may be closed once only with apply=true',async()=>{
 const x=remote();const result=await backfillProcessInventoryLifecycle(5183,x.api,{apply:true});
 assert.equal(result.mode,'EXACT_BACKFILL_APPLY');
 assert.equal(result.results[0].closed,true);
 assert.equal(x.writes(),1);
});
test('historical replay/tampered result or incomplete observation is denied',async()=>{
 for(const opts of [{tamper:true},{rerun:true},{unknown:true}]){
  const x=remote(opts),result=await backfillProcessInventoryLifecycle(5183,x.api,{apply:true});
  assert.equal(x.writes(),0);
  assert.notEqual(result.results?.[0]?.closed,true);
 }
});
test('historical backfill rejects forged request, alternate Issue, and ambiguous bot runs',async()=>{
 const original=remote();const reasons=[];
 for(const issueNumber of [0,-1]){
  const r=await backfillProcessInventoryLifecycle(issueNumber,original.api,{apply:true});
  assert.equal(r.closed,false);reasons.push(r.reason);
 }
 const otherApi=async(route,method,body)=>route==='issues/5184'?issue():original.api(route,method,body);
 const wrong=await backfillProcessInventoryLifecycle(5184,otherApi,{apply:true});
 assert.equal(wrong.closed,false);reasons.push(wrong.reason);
 assert.deepEqual(reasons,['INVALID_ISSUE_NUMBER','INVALID_ISSUE_NUMBER','ISSUE_OUTSIDE_SCOPE']);
 const x=remote();
 const api=async(route,method,body)=>{
  if(route==='issues/5183/comments?per_page=100&page=1'){
   const base=await x.api(route,method,body);
   return [...base,{...base[0],body:base[0].body.replace(runId,'9876543210')}];
  }
  return x.api(route,method,body);
 };
 assert.equal((await backfillProcessInventoryLifecycle(5183,api,{apply:true})).reason,'AMBIGUOUS_HISTORICAL_RUN');
 assert.equal(x.writes(),0);
});
test('historical source workflow is main-only and Owner-authenticated with dry-run default',()=>{
 const y=readFileSync(new URL('../.github/workflows/development-lifecycle.yml',import.meta.url),'utf8');
 assert.match(y,/workflow_dispatch:\s*\n\s+inputs:/);
 assert.match(y,/apply:[\s\S]*?default: false/);
 assert.ok(y.includes("github.actor_id == '327938088'"));
 assert.ok(y.includes("github.ref == 'refs/heads/main'"));
 assert.doesNotMatch(y,/pull_request_target:|self-hosted|issues:\s*write\s*#/);
});

test('foreign marker before genuine bot receipt cannot block valid lifecycle completion',async()=>{
 const x=remote();
 const api=async(route,method,body)=>{
  const value=await x.api(route,method,body);
  if(route==='issues/5183/comments?per_page=100&page=1')
   return [{...value[0],user:{id:123,login:'foreign-user'}},...value];
  return value;
 };
 const out=await runProcessInventoryLifecycle(runId,api);
 assert.equal(out.results[0].closed,true);
 assert.equal(x.writes(),1);
});
test('multiple authenticated bot markers are ambiguous and never close',async()=>{
 for(const backfill of [false,true]){
  const x=remote();
  const api=async(route,method,body)=>{
   const value=await x.api(route,method,body);
   if(route==='issues/5183/comments?per_page=100&page=1')
    return [...value,{...value[0]}];
   return value;
  };
  const out=backfill?await backfillProcessInventoryLifecycle(5183,api,{apply:true}):await runProcessInventoryLifecycle(runId,api);
  assert.equal(out.results[0].reason,'AMBIGUOUS_BOT_RECEIPT');
  assert.equal(x.writes(),0);
 }
});
