import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync,linkSync,existsSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {stagePublicReadback,inspectStagedPublicReadback,writePublicReadbackStage,readPublicReadbackStage,publicReadbackStageFile} from '../controller/public-readback-stage.mjs';
import {bindPublicReadbackScope} from '../controller/public-readback-request-contract.mjs';
function fixture(){
 const path='specs/data/public-readback/consumption-v1.json';
 const bytes=readFileSync(new URL('../'+path,import.meta.url));
 const request={operation:'public-market-spec-readback-readonly',requestId:'pc-test-readback',readbackTarget:'consumption',readbackSpecPath:path,readbackSpecSha256:createHash('sha256').update(bytes).digest('hex')};
 const eventSha='a'.repeat(40);
 const stage={schema:'ZGMINI_PUBLIC_READBACK_STAGE_V2',requestId:request.requestId,issueNumber:6565,runId:'12345',attempt:'1',scope:bindPublicReadbackScope(request,eventSha),base64:bytes.toString('base64')};
 return {request,eventSha,stage,dataRoot:'relative'};
}
test('unauthenticated event never fetches',async()=>{
 let calls=0;
 assert.equal(await stagePublicReadback({event:{},env:{},policy:{},fetchImpl:async()=>{calls++;}}),null);
 assert.equal(calls,0);
});
for(const [name,mutate] of [
 ['tampered bytes',x=>x.stage.base64=Buffer.from('{}').toString('base64')],
 ['request mismatch',x=>x.stage.requestId='pc-other-request'],
 ['event mismatch',x=>x.eventSha='b'.repeat(40)],
 ['path mismatch',x=>x.stage.scope={...x.stage.scope,path:'other.json'}],
 ['digest mismatch',x=>x.request.readbackSpecSha256='0'.repeat(64)],
 ['missing stage',x=>x.stage=null],
 ['target mismatch',x=>x.request.readbackTarget='employment']
])test(name,async()=>{
 const x=fixture();mutate(x);
 assert.equal((await inspectStagedPublicReadback(x)).code,'PUBLIC_READBACK_STAGE_UNVERIFIED');
});
test('valid stage reaches fixed adapter without request override',async()=>{
 const x=fixture();
 assert.equal((await inspectStagedPublicReadback(x)).code,'D1_READ_UNVERIFIED');
});

function authenticatedFixture(){
 const x=fixture(),repo='ansqhd5774-Choi/zgmini-pc-control',owner={login:'ansqhd5774-Choi',id:327938088};
 Object.assign(x.request,{schema:'ZGMINI_PC_JOB_V1',chatId:'chat-6565',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'b'.repeat(40)});
 const event={action:'opened',sender:owner,repository:{id:1442936296,full_name:repo,private:true,owner},issue:{number:6565,title:'pc-job',state:'open',user:owner,labels:[{name:'pc-job'}],body:JSON.stringify(x.request)}};
 const env={GITHUB_REPOSITORY:repo,GITHUB_EVENT_NAME:'issues',GITHUB_REF:'refs/heads/main',GITHUB_WORKFLOW_REF:repo+'/.github/workflows/pc-job.yml@refs/heads/main',GITHUB_RUN_ID:'12345',GITHUB_RUN_ATTEMPT:'1',GITHUB_ACTOR:owner.login,GITHUB_SHA:x.eventSha,GITHUB_TOKEN:'fixture-token-not-real-0000'};
 const policy={controlRepository:repo,sourceRepository:x.request.sourceRepository,mutationsEnabled:false,maxAutomaticRetries:0,operations:{[x.request.operation]:{grade:'A'}}};
 const bytes=Buffer.from(x.stage.base64,'base64'),blobSha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 const ids=['1','2','3','4'].map(v=>v.repeat(40)),parts=x.request.readbackSpecPath.split('/');
 const trees=ids.map((sha,i)=>({sha,truncated:false,tree:[i===3?{path:parts[i],type:'blob',mode:'100644',sha:blobSha,size:bytes.length}:{path:parts[i],type:'tree',mode:'040000',sha:ids[i+1]}]}));
 const commit={sha:x.eventSha,tree:{sha:ids[0]}},blob={sha:blobSha,size:bytes.length,encoding:'base64',content:bytes.toString('base64')};
 const calls=[],routes=new Map([['commits/'+x.eventSha,commit],...trees.map(t=>['trees/'+t.sha,t]),['blobs/'+blobSha,blob]]);
 const fetchImpl=async(url,opts)=>{const prefix='https://api.github.com/repos/'+repo+'/git/';assert.ok(url.startsWith(prefix));assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');const route=url.slice(prefix.length);calls.push(route);assert.ok(routes.has(route));return new Response(JSON.stringify(routes.get(route)));};
 return {x,event,env,policy,commit,trees,blob,calls,fetchImpl};
}
test('authenticated event reads exact commit tree and blob',async()=>{
 const f=authenticatedFixture(),stage=await stagePublicReadback(f);
 assert.deepEqual(stage,f.x.stage);assert.equal(f.calls.length,6);
 assert.equal((await inspectStagedPublicReadback({...f.x,stage})).code,'D1_READ_UNVERIFIED');
});
for(const [name,mutate,count] of [
 ['symlink leaf',f=>f.trees[3].tree[0].mode='120000',5],
 ['symlink ancestor',f=>f.trees[0].tree[0].mode='120000',2],
 ['wrong blob response SHA',f=>f.blob.sha='f'.repeat(40),6],
 ['tampered blob bytes',f=>{const b=Buffer.from(f.blob.content,'base64');b[0]^=1;f.blob.content=b.toString('base64');},6],
 ['wrong approved digest',f=>{f.x.request.readbackSpecSha256='0'.repeat(64);f.event.issue.body=JSON.stringify(f.x.request);},6],
 ['truncated tree',f=>f.trees[1].truncated=true,3],
 ['wrong commit SHA',f=>f.commit.sha='f'.repeat(40),1],
 ['wrong owner',f=>f.env.GITHUB_ACTOR='other',0]
])test('authenticated lookup rejects '+name,async()=>{
 const f=authenticatedFixture();mutate(f);assert.equal(await stagePublicReadback(f),null);assert.equal(f.calls.length,count);
});

function diskFixture(t){
 const x=fixture(),dir=mkdtempSync(path.join(realpathSync(tmpdir()),'readback-stage-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const env={RUNNER_TEMP:dir,GITHUB_RUN_ID:'12345',GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:x.eventSha};
 return {env,issueNumber:6565,request:x.request,stage:x.stage};
}
test('stage file is exclusively created and consumed once',t=>{
 const f=diskFixture(t),file=publicReadbackStageFile(f.env,f.issueNumber);
 writePublicReadbackStage(f);
 assert.throws(()=>writePublicReadbackStage(f),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
 assert.deepEqual(readPublicReadbackStage(f),f.stage);
 assert.equal(existsSync(file),false);
 assert.equal(existsSync(file+'.consumed'),true);
 writeFileSync(file,JSON.stringify(f.stage));
 assert.throws(()=>readPublicReadbackStage(f),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
});
for(const [name,mutate] of [
 ['issue',s=>s.issueNumber++],['run',s=>s.runId='999'],['attempt',s=>s.attempt='2'],
 ['request',s=>s.requestId='other'],['extra key',s=>s.extra=true],
 ['scope extra key',s=>s.scope={...s.scope,extra:true}],
 ['event SHA',s=>s.scope={...s.scope,sourceSha:'b'.repeat(40)}],
 ['bytes',s=>s.base64=Buffer.from('{}').toString('base64')]
])test('disk stage rejects changed '+name,t=>{
 const f=diskFixture(t);mutate(f.stage);
 writeFileSync(publicReadbackStageFile(f.env,f.issueNumber),JSON.stringify(f.stage));
 assert.throws(()=>readPublicReadbackStage(f),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
});
test('disk stage rejects hardlink and noncanonical JSON',t=>{
 const f=diskFixture(t),file=publicReadbackStageFile(f.env,f.issueNumber);
 writeFileSync(file,JSON.stringify(f.stage));linkSync(file,file+'.link');
 assert.throws(()=>readPublicReadbackStage(f),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
 rmSync(file+'.link');writeFileSync(file,JSON.stringify(f.stage)+'\n');
 assert.throws(()=>readPublicReadbackStage(f),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
});
test('stage path rejects traversal, missing attempt and invalid issue',t=>{
 const f=diskFixture(t);
 for(const env of [{...f.env,RUNNER_TEMP:'relative'},{...f.env,GITHUB_RUN_ID:'../1'},{...f.env,GITHUB_RUN_ATTEMPT:undefined}])
  assert.throws(()=>publicReadbackStageFile(env,f.issueNumber),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
 assert.throws(()=>publicReadbackStageFile(f.env,0),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});
});
