import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deliver2782EvidenceInternal,create2782DeliveryApi} from './native-2782-private-delivery.mjs';
const repo='ansqhd5774-Choi/zgmini-private-results';
const destination={id:1483026037,owner:{id:327938088},full_name:repo,private:true,visibility:'private',permissions:{push:true}};
const evidence={files:Array.from({length:4},(_,i)=>({path:'fixture-'+i,base64:'PRIVATE_FIXTURE'})),journal:{base64:'PRIVATE_JOURNAL'}};
function fixture({dest=destination,prior=null,readback=true}={}){
 let writes=0,stored=prior;
 const api=async(endpoint,options={})=>{
  if(endpoint==='repos/'+repo)return dest;
  if(options.method==='PUT'){
   writes++;assert.equal(Object.hasOwn(options.body,'sha'),false);
   const bytes=Buffer.from(options.body.content,'base64');
   assert.deepEqual(JSON.parse(bytes),evidence);
   stored={type:'file',size:bytes.length,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
   return {};
  }
  if(!stored)throw Object.assign(Error('missing'),{status:404});
  return readback?stored:{...stored,sha:'wrong'};
 };
 return {api,collect:()=>evidence,writes:()=>writes};
}
test('private delivery returns metadata only',async()=>{
 const f=fixture(),r=await deliver2782EvidenceInternal(f);
 assert.equal(r.status,'PASS');assert.equal(f.writes(),1);
 assert.equal(r.fileCount,4);assert.equal(r.releaseAuthorized,false);
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE_FIXTURE|PRIVATE_JOURNAL|base64/);
});
test('public destination blocks before upload',async()=>{
 const f=fixture({dest:{...destination,private:false}});
 assert.equal((await deliver2782EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),0);
});
test('existing conflict never overwritten',async()=>{
 const f=fixture({prior:{type:'file',sha:'wrong',size:1}});
 assert.equal((await deliver2782EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),0);
});
test('readback mismatch fails closed without retry',async()=>{
 const f=fixture({readback:false});
 assert.equal((await deliver2782EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),1);
});
test('collector failure returns no private exception text',async()=>{
 const r=await deliver2782EvidenceInternal({api:()=>assert.fail(),collect:()=>{throw Error('PRIVATE_JOURNAL');}});
 assert.equal(r.status,'STATE_UNKNOWN');assert.doesNotMatch(JSON.stringify(r),/PRIVATE_JOURNAL/);
});
test('failure phase codes are bounded and do not expose private error content',async()=>{
 const samples=[
  {collect:()=>{throw Object.assign(Error('SENSITIVE_NATIVE_BYTES'),{evidenceStage:'NATIVE_FILE_READ_UNVERIFIED'});},api:()=>assert.fail(),expected:'NATIVE_FILE_READ_UNVERIFIED'},
  {collect:()=>{throw Object.assign(Error('SENSITIVE'),{evidenceStage:'API_SECRET'});},api:()=>assert.fail(),expected:'COLLECT_NATIVE_EVIDENCE'},
  {...fixture({dest:{...destination,private:false}}),expected:'PRIVATE_REPO_VISIBILITY_MISMATCH'},
  {...fixture({prior:{type:'file',sha:'wrong',size:1}}),expected:'READ_PRIVATE_TARGET'},
  {...fixture({readback:false}),expected:'VERIFY_PRIVATE_READBACK'}
 ];
 for(const sample of samples){const result=await deliver2782EvidenceInternal(sample);assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.failedStage,sample.expected);assert.doesNotMatch(JSON.stringify(result),/SENSITIVE|PRIVATE_FIXTURE|PRIVATE_JOURNAL|API_SECRET|base64/);}
});
test('fail-closed response does not identify private GitHub API errors',async()=>{
 const result=await deliver2782EvidenceInternal({collect:()=>evidence,api:()=>{throw Error('gh access token or stderr secret');}});
 assert.equal(result.failedStage,'PRIVATE_REPO_API_FAILED');assert.doesNotMatch(JSON.stringify(result),/token|stderr|secret/i);
});
test('API rejects arbitrary endpoints before process execution',async()=>{
 const api=create2782DeliveryApi(()=>assert.fail());
 await assert.rejects(api('repos/other/public'),/STOP/);
});

test('wrong owner or missing push permission prevents delivery',async()=>{for(const dest of [{...destination,owner:{id:0}},{...destination,permissions:{push:false}}]){const f=fixture({dest});assert.equal((await deliver2782EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),0);}});

test('repository identity failures remain bounded and never upload',async()=>{for(const [dest,stage] of [[{...destination,id:0},'PRIVATE_REPO_ID_MISMATCH'],[{...destination,owner:{id:0}},'PRIVATE_REPO_OWNER_MISMATCH'],[{...destination,full_name:'SENSITIVE'},'PRIVATE_REPO_NAME_MISMATCH'],[{...destination,visibility:'public'},'PRIVATE_REPO_VISIBILITY_MISMATCH'],[{...destination,permissions:{push:false}},'PRIVATE_REPO_PUSH_DENIED']]){const f=fixture({dest});const result=await deliver2782EvidenceInternal(f);assert.equal(result.failedStage,stage);assert.equal(f.writes(),0);assert.doesNotMatch(JSON.stringify(result),/SENSITIVE|PRIVATE_FIXTURE|base64/);}});

test('fixed API diagnostics do not leak stderr or response',async()=>{for(const [run,stage] of [[()=>{throw Object.assign(Error('SECRET'),{code:'ETIMEDOUT'})},'PRIVATE_REPO_TIMEOUT'],[()=>{throw Object.assign(Error('SECRET'),{code:'ENOENT'})},'PRIVATE_REPO_CLI_UNAVAILABLE'],[()=>{throw Object.assign(Error('SECRET'),{stderr:'SECRET (HTTP 403)'})},'PRIVATE_REPO_ACCESS_DENIED'],[()=> 'SECRET invalid JSON','PRIVATE_REPO_JSON_INVALID']]){const result=await deliver2782EvidenceInternal({api:create2782DeliveryApi(run),collect:()=>evidence});assert.equal(result.failedStage,stage);assert.doesNotMatch(JSON.stringify(result),/SECRET/);}});

// Verify the production dispatch boundary without accessing operating credentials.
test('2782 private delivery is gated by completed isolated worker verification',async()=>{
 const {readFileSync}=await import('node:fs');
 const operations=readFileSync(new URL('./operations.mjs',import.meta.url),'utf8');
 const engine=readFileSync(new URL('./engine.mjs',import.meta.url),'utf8');
 const worker=operations.split("if(request.operation==='native-2782-private-evidence-readonly'){")[1].split("if(request.operation===")[0];
 assert.match(worker,/collectFixed2782Evidence\(\)/);
 assert.match(worker,/NATIVE_2782_EVIDENCE_VERIFIED/);
 assert.doesNotMatch(worker,/deliverFixed2782Evidence|base64/);
 assert.match(engine,/await finalize2782WorkerDelivery\(request,childResult,report,async\(\)=>\{/);
 assert.match(engine,/return await deliverFixed2782Evidence\(\)/);
 const {finalize2782WorkerDelivery}=await import('./engine.mjs');
 const request={operation:'native-2782-private-evidence-readonly'};
 let calls=0;
 const deliver=async()=>{calls++;return {status:'PASS',code:'NATIVE_2782_PRIVATE_EVIDENCE_DELIVERED'};};
 for(const child of [{code:1},{code:null},{code:0,timedOut:true},{code:0,terminationUnknown:true}]){
  const report={status:child.timedOut||child.terminationUnknown?'STATE_UNKNOWN':'PASS',code:'NATIVE_2782_EVIDENCE_VERIFIED'};
  await finalize2782WorkerDelivery(request,child,report,deliver);
  assert.notEqual(report.status,'PASS');
 }
 const report={status:'PASS',code:'NATIVE_2782_EVIDENCE_VERIFIED'};
 await finalize2782WorkerDelivery(request,{code:0},report,deliver);
 assert.equal(calls,1);assert.equal(report.code,'NATIVE_2782_PRIVATE_EVIDENCE_DELIVERED');
});

test('historical worker failure survives engine boundary without private delivery',async()=>{
 const {finalize2782WorkerDelivery}=await import('./engine.mjs');
 const request={operation:'native-2782-private-evidence-readonly'};
 for(const failedStage of ['NATIVE_SNAPSHOT_UNVERIFIED','NATIVE_PATH_UNVERIFIED','NATIVE_FILE_READ_UNVERIFIED','NATIVE_INVENTORY_SHA256_UNVERIFIED','NATIVE_DOUBLE_READ_UNVERIFIED']){
  const result={status:'STATE_UNKNOWN',code:'NATIVE_2782_PRIVATE_DELIVERY_STOP',failedStage,privateText:'SECRET_FIXTURE'};
  const report={status:result.status,code:result.code,result};
  await finalize2782WorkerDelivery(request,{code:0},report,()=>assert.fail('must not deliver'));
  assert.equal(report.result.failedStage,failedStage);assert.doesNotMatch(JSON.stringify(report),/SECRET_FIXTURE/);
 }
});

test('actual isolated worker process preserves historical failure through engine', {skip:process.platform==='win32'}, async t=>{
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 const {finalize2782WorkerDelivery}=await import('./engine.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'2782-worker-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const input=path.join(root,'input.json'),output=path.join(root,'output.json');
 const request={operation:'native-2782-private-evidence-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'956fed4d3e3804f229c5a82374e6fdd582cc0ab5'};
 fs.writeFileSync(input,JSON.stringify({request,context:{workspace:root,dataRoot:root}}));
 const child=spawnSync(process.execPath,[fileURLToPath(new URL('./worker.mjs',import.meta.url)),input,output],{cwd:root,encoding:'utf8',timeout:20000});
 assert.ifError(child.error);assert.equal(child.status,0,child.stderr);
 const result=JSON.parse(fs.readFileSync(output,'utf8'));
 assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.code,'NATIVE_2782_PRIVATE_DELIVERY_STOP');assert.equal(result.failedStage,'NATIVE_SNAPSHOT_UNVERIFIED');
 const report={status:result.status,code:result.code,result};
 await finalize2782WorkerDelivery(request,{code:child.status},report,()=>assert.fail('delivery forbidden'));
 assert.equal(report.result.failedStage,'NATIVE_SNAPSHOT_UNVERIFIED');
 assert.equal(report.result.operationalWrites,0);
});
