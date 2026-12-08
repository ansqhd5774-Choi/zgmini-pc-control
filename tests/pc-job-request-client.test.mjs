import {createHash} from 'node:crypto';
import test from 'node:test';import assert from 'node:assert/strict';
import {buildPcJobIssue,submitPcJob,classifyPcJobRun} from '../tools/pc-job-request.mjs';
const request=()=>({schema:'ZGMINI_PC_JOB_V1',requestId:'pc-intake-client-fixture-20261208-01',chatId:'chat-intake-client-fixture-20261208',operation:'runner-smoke',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)});
test('client fixes exact title, atomic label and compact body before submission',()=>{const p=buildPcJobIssue(request());assert.equal(p.title,'pc-job');assert.deepEqual(p.labels,['pc-job']);assert.equal(p.body,JSON.stringify(request()));assert.equal(p.repository,'ansqhd5774-Choi/zgmini-pc-control');});
test('invalid operation, extra fields and source contract stop before any API call',()=>{for(const patch of [{operation:'pc-writer-source-install'},{title:'arbitrary'},{sourceBranch:'topic'},{sourceSha:'bad'}]){let calls=0;assert.throws(()=>submitPcJob({...request(),...patch},{api:()=>{calls++}}));assert.equal(calls,0);}});
test('client refuses other identities and existing requests without creating duplicates',()=>{let posts=0;assert.throws(()=>submitPcJob(request(),{api:()=>({id:1,login:'foreign'})}),/OWNER_DENIED/);const r=submitPcJob(request(),{api:(route,method)=>{if(method==='POST')posts++;return route==='user'?{id:327938088,login:'ansqhd5774-Choi'}:{incomplete_results:false,total_count:1,items:[{number:6422}]};}});assert.equal(r.state,'EXISTING_REQUEST_REVIEW_REQUIRED');assert.equal(posts,0);});
test('POST is canonical and an ambiguous response is never retried',()=>{for(const lost of [false,true]){let posts=0;const r=submitPcJob(request(),{api:(route,method,p)=>{if(route==='user')return{id:327938088,login:'ansqhd5774-Choi'};if(method==='GET')return{incomplete_results:false,total_count:0,items:[]};posts++;assert.equal(p.title,'pc-job');assert.deepEqual(p.labels,['pc-job']);if(lost)throw Error('private-error-do-not-print');return {...p,number:100,user:{id:327938088},labels:[{name:'pc-job'}]};}});assert.equal(posts,1);assert.equal(r.state,lost?'SUBMISSION_STATE_UNKNOWN':'SUBMITTED_NOT_EXECUTED');assert.equal(r.automaticRetries,0);}});
test('completed failure/skipped cannot be reported as RUNNING; workflow success is not runtime PASS',()=>{const jobs=[{name:'approved-pc-job',conclusion:'skipped'},{name:'public-approved-a',conclusion:'skipped'},{name:'public-readonly-intake',conclusion:'failure'}];assert.equal(classifyPcJobRun({status:'completed',conclusion:'failure'},jobs),'INTAKE_REJECTED');jobs[2].conclusion='skipped';assert.equal(classifyPcJobRun({status:'completed',conclusion:'skipped'},jobs),'NOT_STARTED');jobs[1].conclusion='success';assert.equal(classifyPcJobRun({status:'completed',conclusion:'success'},jobs),'WORKFLOW_COMPLETED_RESULT_REQUIRED');});

const scopePath='approvals/writer-preimage/client-fixture.json';
const scopeBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',files:[{path:'lib/example.mjs',change:'M'}],allowOtherPaths:false})+'\n');
const scoped=()=>({...request(),operation:'writer-install-preimage-readonly',preimageManifestPath:scopePath,preimageManifestSha256:createHash('sha256').update(scopeBytes).digest('hex')});
const remote=(bytes=scopeBytes)=>({type:'file',path:scopePath,encoding:'base64',content:bytes.toString('base64')});
function scopedApi(data,{existing=false}={}){
 const calls=[];
 return {calls,api:(route,method,p)=>{
  calls.push({route,method});
  if(route==='user')return{id:327938088,login:'ansqhd5774-Choi'};
  if(route.startsWith('search/issues?'))return{incomplete_results:false,total_count:existing?1:0,items:existing?[{number:6422}]:[]};
  if(method==='POST')return{...p,number:100,user:{id:327938088},labels:[{name:'pc-job'}]};
  assert.equal(route,'repos/ansqhd5774-Choi/zgmini-pc-control/contents/'+scopePath+'?ref=main');
  if(data instanceof Error)throw data;
  return data;
 }};
}
test('scoped client validates exact remote manifest before one POST',()=>{
 const x=scopedApi(remote());
 const result=submitPcJob(scoped(),{api:x.api});
 assert.equal(result.state,'SUBMITTED_NOT_EXECUTED');
 assert.deepEqual(x.calls.map(c=>c.method),['GET','GET','GET','POST']);
});
test('missing, malformed, wrong path and wrong digest manifests never POST',()=>{
 for(const [data,code] of [[Error('HTTP 404'),'REQUEST_PREIMAGE_MANIFEST_FETCH_STOP'],[{...remote(),type:'dir'},'REQUEST_PREIMAGE_MANIFEST_FETCH_STOP'],[{...remote(),path:'other'},'REQUEST_PREIMAGE_MANIFEST_FETCH_STOP'],[{...remote(),content:'!bad'},'REQUEST_PREIMAGE_MANIFEST_FETCH_STOP'],[remote(Buffer.concat([scopeBytes,Buffer.from(' ')])),'PREIMAGE_STAGE_MANIFEST_HASH_STOP']]){
  const x=scopedApi(data);
  assert.throws(()=>submitPcJob(scoped(),{api:x.api}),new RegExp(code));
  assert.equal(x.calls.filter(c=>c.method==='POST').length,0);
 }
});
test('valid digest does not permit invalid scope; existing request skips manifest lookup',()=>{
 const bad=Buffer.from(JSON.stringify({invalid:true})+' '.repeat(32));
 const x=scopedApi(remote(bad));
 assert.throws(()=>submitPcJob({...scoped(),preimageManifestSha256:createHash('sha256').update(bad).digest('hex')},{api:x.api}),/PREIMAGE_STAGE_MANIFEST_SCOPE_STOP/);
 assert.equal(x.calls.length,3);
 const existing=scopedApi(Error('not needed'),{existing:true});
 assert.equal(submitPcJob(scoped(),{api:existing.api}).state,'EXISTING_REQUEST_REVIEW_REQUIRED');
 assert.equal(existing.calls.length,2);
});
