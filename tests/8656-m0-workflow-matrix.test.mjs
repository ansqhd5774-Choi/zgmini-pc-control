import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root = new URL('../docs/plans/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
test('M0 inventory and evidence index have exact repository-qualified coverage', () => {
  const matrix = read('8656-m0-workflow-matrix.md');
  const inventory = [...matrix.matchAll(/^\| (zgmini|control) \/ [^|]+ \| ([^|]+\.yml) \|/gm)].map(m=>m[1]+'/'+m[2]);
  assert.equal(inventory.length,112);
  assert.equal(new Set(inventory).size,112);
  const core = ['development-lifecycle','ci-approval-event-intake','ci-approved-writer-b-once','pc-job'].map(n=>'control/'+n+'.yml');
  const evidence = [...core];
  const links = [...matrix.matchAll(/\]\((8656-m0-job-evidence-[\w-]+\.json)\)/g)].map(m=>m[1]);
  assert.equal(links.length,14);
  for(const link of links){
    const data=JSON.parse(read(link));
    for(const row of data.rows){
      assert.match(row.blob,/^[a-f0-9]{40}$/);
      assert.ok(row.lines?.length || row.sourceExcerpt?.length);
      evidence.push((row.repository?.endsWith('/zgmini')?'zgmini':'control')+'/'+row.file);
    }
  }
  assert.equal(evidence.length,112);
  assert.equal(new Set(evidence).size,112);
  assert.deepEqual(evidence.sort(),inventory.sort());
});

import {extractWorkflowEvidence} from '../tools/8656-workflow-job-evidence.mjs';
import {readdirSync} from 'node:fs';
test('job overrides, inheritance, multiline commands and events retain source evidence',()=>{
 const source = 'on:\n  workflow_run:\n    workflows: [Build]\n    types: [completed]\npermissions:\n  contents: read\njobs:\n  first:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: |\n          echo first\n          echo second\n  second:\n    permissions: {}\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo third\n';
 const result=extractWorkflowEvidence(source,'fixture.yml');
 assert.equal(result.rows.length,2);
 assert.equal(result.rows[0].permissionOrigin,'workflow');
 assert.match(result.rows[0].permissionSource,/contents: read/);
 assert.equal(result.rows[1].permissionOrigin,'job');
 assert.match(result.rows[1].permissionSource,/permissions: \{\}/);
 assert.match(result.rows[0].jobSource,/echo first\n          echo second/);
 assert.match(result.eventSource,/workflow_run/);
 assert.equal(extractWorkflowEvidence(source.replace('permissions:\n  contents: read\n',''),'fixture.yml').rows[0].permissionOrigin,'repository-default-unresolved');
});
test('extract evidence from every current Controller workflow',()=>{
 const dir=new URL('../.github/workflows/',import.meta.url);
 const files=readdirSync(dir).filter(n=>/\.ya?ml$/.test(n));
 assert.ok(files.length>=100);
 for(const file of files){
   const result=extractWorkflowEvidence(readFileSync(new URL(file,dir),'utf8'),file);
   assert.ok(result.rows.length,file);
   for(const row of result.rows){
     assert.ok(row.jobSource.includes(row.job+':'),file);
     assert.ok(row.eventSource,file);
     assert.ok(['job','workflow','repository-default-unresolved'].includes(row.permissionOrigin),file);
   }
 }
});

import {createHash} from 'node:crypto';
test('extract all twelve pinned public zgmini workflow blobs', {timeout:120000}, async()=>{
 const rows=['01','02'].flatMap(n=>JSON.parse(read('8656-m0-job-evidence-zgmini-'+n+'.json')).rows);
 assert.equal(rows.length,12);
 for(const row of rows){
   const fixtures=JSON.parse(read('8656-zgmini-workflow-fixtures.json'));
   assert.equal(fixtures.length,12);
   const fixture=fixtures.find(f=>f.file===row.file&&f.sha===row.blob);
   assert.ok(fixture,row.file);
   const bytes=Buffer.from(fixture.source,'utf8');
   assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),row.blob,row.file);
   const result=extractWorkflowEvidence(bytes.toString('utf8'),row.file);
   assert.ok(result.rows.length,row.file);
   for(const job of result.rows){assert.ok(job.eventSource,row.file);assert.ok(job.jobSource,row.file);}
 }
});

import {verifyCompletedRun,advanceCheckpoint} from '../tools/8656-event-state.mjs';
test('M1 completed run rejects foreign, stale, failed and non-PR evidence',()=>{
 const expected={repositoryId:1442936296,workflowId:1,runId:2,attempt:1,pr:8659,headSha:'a'.repeat(40)};
 const observed={...expected,status:'completed',conclusion:'success',event:'pull_request'};
 assert.equal(verifyCompletedRun(expected,observed),true);
 for(const change of [{repositoryId:2},{workflowId:2},{runId:3},{attempt:2},{pr:1},{headSha:'b'.repeat(40)},{conclusion:'failure'},{event:'push'},{status:'in_progress'}]) assert.equal(verifyCompletedRun(expected,{...observed,...change}),false);
});
test('M1 advisory checkpoint rejects skipped stages and repeated evidence',()=>{
 const start={stage:'SOURCE_READY',seen:[]};
 const next=advanceCheckpoint(start,'CI_PENDING','source:1');
 assert.equal(next.status,'ADVISORY_ONLY');
 assert.equal(advanceCheckpoint(next.checkpoint,'CI_VERIFIED','source:1').status,'DUPLICATE');
 assert.throws(()=>advanceCheckpoint(start,'APPROVAL_VERIFIED','other'),/INVALID_TRANSITION/);
 assert.deepEqual(start.seen,[]);
});

import {verifyDualApproval,persistCheckpoint} from '../tools/8656-approval-checkpoint.mjs';
test('M1 dual approval fails closed without verified owner scope',async()=>{
 await assert.rejects(verifyDualApproval({getJson:async()=>[],installedSourceSha:'a'.repeat(40),targetSha:'b'.repeat(40),workflowId:1,workflowBlobSha:'c'.repeat(40)}),/CI_OWNER_SUBMISSION_SCOPE_UNVERIFIED/);
});
test('M1 checkpoint CAS contract rejects stale revision and concurrent writes',async()=>{
 let row={revision:0,checkpoint:{stage:'SOURCE_READY',seen:[]}};
 const store={read:async()=>structuredClone(row),compareAndSwap:async(k,rev,value)=>{if(row.revision!==rev)return false;row=structuredClone(value);return true;}};
 const args={store,key:'8656',expectedRevision:0,next:'CI_PENDING',evidenceKey:'source:1'};
 const results=await Promise.all([persistCheckpoint(args),persistCheckpoint(args)]);
 assert.deepEqual(results.map(x=>x.status).sort(),['CHECKPOINT_SAVED','RECONCILE_REQUIRED']);
 assert.equal(row.revision,1);
 assert.equal((await persistCheckpoint({...args,expectedRevision:1})).status,'DUPLICATE');
 assert.equal((await persistCheckpoint({...args,expectedRevision:1,next:'CI_VERIFIED',evidenceKey:'ci:1'})).status,'CHECKPOINT_SAVED');
 assert.equal(row.revision,2);
});

import {createCheckpointStore} from '../tools/8656-checkpoint-store.mjs';
import {mkdtemp as checkpointTemp,rm as checkpointRemove} from 'node:fs/promises';
import {tmpdir as checkpointTmpdir} from 'node:os';
import {join as checkpointJoin} from 'node:path';
test('M1 persistent checkpoint reopens and rejects concurrent revision publication',async()=>{
 const dir=await checkpointTemp(checkpointJoin(checkpointTmpdir(),'8656-'));
 try{
  const first=createCheckpointStore(dir);
  assert.equal(await first.compareAndSwap('case',-1,{revision:0,checkpoint:{stage:'SOURCE_READY',seen:[]}}),true);
  const second=createCheckpointStore(dir);
  const args={key:'case',expectedRevision:0,next:'CI_PENDING',evidenceKey:'source:1'};
  const results=await Promise.all([persistCheckpoint({...args,store:first}),persistCheckpoint({...args,store:second})]);
  assert.deepEqual(results.map(x=>x.status).sort(),['CHECKPOINT_SAVED','RECONCILE_REQUIRED']);
  const reopened=createCheckpointStore(dir);
  assert.equal((await reopened.read('case')).revision,1);
  assert.equal((await persistCheckpoint({...args,store:reopened,expectedRevision:1})).status,'DUPLICATE');
  assert.equal((await persistCheckpoint({...args,store:reopened,expectedRevision:1,next:'CI_VERIFIED',evidenceKey:'ci:1'})).status,'CHECKPOINT_SAVED');
 }finally{await checkpointRemove(dir,{recursive:true,force:true});}
});

import {createGithubCheckpointStore} from '../tools/8656-github-checkpoint-store.mjs';
test('M1 GitHub checkpoint adapter rejects conflicts and restores verified state across clients',async()=>{
 let blob=null;
 const get=async()=>blob?{status:200,...blob}:{status:404};
 const put=async({sha,content})=>{
  if(sha!==blob?.sha)return {status:409};
  const bytes=Buffer.from(content,'base64');
  blob={content,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
  return {status:201};
 };
 const ports={get,put,repository:'fixture/state',ref:'checkpoint-state'};
 const first=createGithubCheckpointStore(ports);
 assert.equal(await first.compareAndSwap('case',-1,{revision:0,checkpoint:{stage:'SOURCE_READY',seen:[]}}),true);
 const second=createGithubCheckpointStore(ports);
 const args={key:'case',expectedRevision:0,next:'CI_PENDING',evidenceKey:'source:1'};
 const results=await Promise.all([persistCheckpoint({...args,store:first}),persistCheckpoint({...args,store:second})]);
 assert.deepEqual(results.map(x=>x.status).sort(),['CHECKPOINT_SAVED','RECONCILE_REQUIRED']);
 assert.equal((await createGithubCheckpointStore(ports).read('case')).revision,1);
 blob.sha='0'.repeat(40);
 await assert.rejects(second.read('case'),/STATE_BLOB_MISMATCH/);
 assert.throws(()=>createGithubCheckpointStore({...ports,ref:'main'}),/INVALID_STATE_PORT/);
});
