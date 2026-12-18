import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAttemptGithubWriter} from '../tools/7057-monitor-attempt-github-writer.mjs';
import {registerNotificationAttempt} from '../tools/7057-monitor-attempt-register.mjs';
const rev='a'.repeat(40),next='b'.repeat(40),path='monitor/7057/attempts/'+'c'.repeat(64)+'.json',bytes=Buffer.from('{}\n');
const repository={nameWithOwner:'ansqhd5774-Choi/zgmini-private-results',isPrivate:true,object:{oid:rev,__typename:'Commit'},target:null};
const check={data:{repository}},commit={data:{createCommitOnBranch:{commit:{oid:next}}}};
const response=(data,ok=true)=>({ok,json:async()=>data});
const file=(p,b)=>({type:'file',path:p,encoding:'base64',content:b.toString('base64'),size:b.length,sha:createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')});
function fixture(...responses){const calls=[];const io=createAttemptGithubWriter({token:'fixture-token',branch:'main',fetchImpl:async(url,options)=>{calls.push({url,options});const r=responses.shift();if(r instanceof Error)throw r;if(!r)throw Error('unexpected call');return r;}});return {io,calls};}
const args={path,expectedRevision:rev,bytes};
test('create and pinned readback',async()=>{const f=fixture(response(check),response(commit),response(file(path,bytes)));assert.deepEqual(await f.io.createOnlyCAS(args),{status:'COMMITTED',revision:next});const input=JSON.parse(f.calls[1].options.body).variables.input;assert.equal(input.expectedHeadOid,rev);assert.deepEqual(input.branch,{repositoryNameWithOwner:repository.nameWithOwner,branchName:'main'});assert.deepEqual(input.fileChanges,{additions:[{path,contents:bytes.toString('base64')}]});assert.deepEqual(await f.io.readPinned({path,revision:next}),{revision:next,bytes});assert.ok(f.calls[2].url.endsWith('?ref='+next));assert.equal(f.calls.length,3);});
test('existing file prevents mutation',async()=>{const f=fixture(response({data:{repository:{...repository,target:{oid:next,__typename:'Blob'}}}}));assert.equal((await f.io.createOnlyCAS(args)).status,'CONFLICT');assert.equal(f.calls.length,1);});
test('concurrent head conflict is unknown without retry',async()=>{const f=fixture(response(check),response({errors:[{type:'STALE_DATA',message:'Expected head does not match'}]}));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,2);});
test('preflight HTTP error blocks mutation',async()=>{const f=fixture(response({},false));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,1);});
test('mutation HTTP error no retry',async()=>{const f=fixture(response(check),response({},false));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,2);});
test('transport timeout no retry',async()=>{const f=fixture(response(check),Error('timeout'));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,2);});
test('partial GraphQL response fails closed',async()=>{const f=fixture(response({...check,errors:[{message:'partial'}]}));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,1);});
test('wrong repository privacy or missing commit blocks',async()=>{for(const patch of [{isPrivate:false},{object:null},{nameWithOwner:'other/repo'},{target:undefined}]){const r={...repository,...patch};if(patch.target===undefined&&Object.hasOwn(patch,'target'))delete r.target;const f=fixture(response({data:{repository:r}}));assert.equal((await f.io.createOnlyCAS(args)).status,'UNKNOWN');assert.equal(f.calls.length,1);}});
test('invalid path and branch blocked',async()=>{const f=fixture();assert.equal((await f.io.createOnlyCAS({...args,path:'monitor/7057/inventory.json'})).status,'UNKNOWN');assert.equal(f.calls.length,0);assert.throws(()=>createAttemptGithubWriter({token:'fixture',branch:'other'}),/WRITER_CONFIG_INVALID/);});
test('readback blob mismatch rejected',async()=>{const f=fixture(response({...file(path,bytes),sha:rev}));await assert.rejects(f.io.readPinned({path,revision:next}),/FILE_INVALID/);});
test('readback noncanonical base64 rejected',async()=>{const f=fixture(response({...file(path,bytes),content:bytes.toString('base64')+'!'}));await assert.rejects(f.io.readPinned({path,revision:next}),/FILE_INVALID/);});
test('valid but different stored bytes block registration',async()=>{let p;let n=0;const io=createAttemptGithubWriter({token:'fixture',branch:'main',fetchImpl:async(url,opts)=>{n++;if(n===1)return response(check);if(n===2){p=JSON.parse(opts.body).variables.input.fileChanges.additions[0].path;return response(commit);}return response(file(p,Buffer.from('different')));}});const r=await registerNotificationAttempt({key:'request-1/'+rev+'/'+'d'.repeat(64),automationId:'Automation_'+'1'.repeat(32),issueNumber:8048,runId:123,expectedRevision:rev,io});assert.equal(r.code,'READBACK_MISMATCH');assert.equal(n,3);});

import {createGithubCasStorage} from '../tools/monitor-github-cas-storage.mjs';
test('shared CAS supports separate namespaces and rejects cross namespace writes',async()=>{
 for(const namespace of ['alpha','beta']){
  const calls=[],p='monitor/'+namespace+'/attempts/'+'c'.repeat(64)+'.json';
  const io=createGithubCasStorage({token:'fixture',repository:repository.nameWithOwner,branch:'main',namespace,kind:'attempts',maxBytes:65536,headline:'fixture',fetchImpl:async(url,opts)=>{calls.push(JSON.parse(opts.body));return response(calls.length===1?check:commit);}});
  assert.equal((await io.createOnlyCAS({...args,path:p})).status,'COMMITTED');
  assert.equal(calls[1].variables.input.fileChanges.additions[0].path,p);
  assert.equal((await io.createOnlyCAS(args)).status,'UNKNOWN');
  assert.equal((await io.compareAndSwap({...args,path:p})).status,'UNKNOWN');
  assert.equal(calls.length,2);
 }
});
test('shared CAS rejects traversal namespace and invalid repository',()=>{
 const opts={token:'fixture',repository:repository.nameWithOwner,branch:'main',namespace:'../bad',kind:'attempts',maxBytes:65536,headline:'fixture'};
 assert.throws(()=>createGithubCasStorage(opts),/WRITER_CONFIG_INVALID/);
 assert.throws(()=>createGithubCasStorage({...opts,namespace:'alpha',repository:'../repo'}),/WRITER_CONFIG_INVALID/);
});
test('shared inventory CAS does not retry uncertain mutation',async()=>{
 const p='monitor/alpha/inventory.json';let n=0;
 const io=createGithubCasStorage({token:'fixture',repository:repository.nameWithOwner,branch:'main',namespace:'alpha',kind:'inventory',maxBytes:65536,headline:'fixture',fetchImpl:async()=>{if(++n===1)return response(file(p,bytes));throw Error('timeout');}});
 assert.equal((await io.compareAndSwap({path:p,expectedRevision:rev,expectedBlobSha:file(p,bytes).sha,bytes})).status,'UNKNOWN');assert.equal(n,2);
});
