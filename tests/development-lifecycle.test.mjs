import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyPullRequest,maintainPullRequest,closeVerifiedDiagnostic,runDiagnosticLifecycle,REPO} from '../tools/development-lifecycle.mjs';
const repo={id:1442936296,full_name:REPO,owner:{id:327938088}};
const pr=()=>({state:'open',user:{id:327938088},draft:false,mergeable:true,
 base:{ref:'main',sha:'a'.repeat(40),repo},head:{ref:'codex/work',sha:'b'.repeat(40),repo}});
test('behind is a history-preserving update opportunity, not a failed PR',()=>{
 const p=classifyPullRequest(pr(),{behind_by:2});assert.equal(p.action,'UPDATE_BRANCH');assert.equal(p.expectedHead,'b'.repeat(40));
 assert.equal(classifyPullRequest({...pr(),mergeable:false},{behind_by:2}).reason,'CONFLICT_FILES_NEED_RESOLUTION');
 assert.equal(classifyPullRequest({...pr(),mergeable:null},{behind_by:2}).action,'NONE');
});
test('Main mirror, foreign repo and non-Owner source are never mutated',()=>{
 for(const p of [{...pr(),head:{...pr().head,ref:'main'}},{...pr(),user:{id:1}},
  {...pr(),head:{...pr().head,repo:{...repo,id:1}}}])assert.equal(classifyPullRequest(p,{behind_by:2}).reason,'OUTSIDE_SOURCE_PR_SCOPE');
});
test('green Draft becomes a candidate, never automatically Ready or merged',()=>{
 const x=classifyPullRequest({...pr(),draft:true},{behind_by:0},[{status:'completed',conclusion:'success'}]);
 assert.equal(x.reason,'READY_CANDIDATE_IMPLEMENTATION_REVIEW');assert.equal(x.action,'NONE');
});
test('branch update uses expected-head CAS and only one request',async()=>{
 const writes=[];await maintainPullRequest(12,async(route,method='GET',body)=>{
  if(method!=='GET'){writes.push({route,body});return {};}
  if(route==='pulls/12')return pr();if(route.startsWith('compare/'))return {behind_by:3};return {check_runs:[]};
 });assert.deepEqual(writes,[{route:'pulls/12/update-branch',body:{expected_head_sha:'b'.repeat(40)}}]);
});
test('head race and uncertain update are observed without a retry',async()=>{
 let reads=0,writes=0;
 const api=async(route,method='GET')=>{if(method!=='GET'){writes++;throw Error('network');}if(route==='pulls/12')return reads++===0?pr():{...pr(),head:{...pr().head,sha:'c'.repeat(40)}};if(route.startsWith('compare/'))return {behind_by:2};return {check_runs:[]};};
 assert.equal((await maintainPullRequest(12,api)).reason,'HEAD_CHANGED_REUSE_NEW_EVENT');assert.equal(writes,0);
 reads=0;const out=await maintainPullRequest(12,async(route,m,b)=>route==='pulls/12'?pr():api(route,m,b));assert.equal(out.reason,'UPDATE_NOT_CONFIRMED_RECONCILE_HEAD');assert.equal(writes,1);
});
test('incomplete diagnostic cannot trigger an Issue mutation',async()=>{
 let calls=0;const r=await closeVerifiedDiagnostic({},async()=>{calls++;});assert.equal(r.closed,false);assert.equal(calls,0);
});
test('write-capable workflow executes only Main and metadata failure is advisory',()=>{
 const y=fs.readFileSync(new URL('../.github/workflows/development-lifecycle.yml',import.meta.url),'utf8');
 const block=y.split('  maintain-source-and-receipts:')[1];assert.match(block,/ref: main/);assert.match(block,/continue-on-error: true/);
 assert.doesNotMatch(block,/head\.sha|self-hosted|secrets\.|pull_request_target|force|rebase/);
 const tests=fs.readFileSync(new URL('../.github/workflows/development-lifecycle-source-tests.yml',import.meta.url),'utf8');
 assert.match(tests,/contents: read/);assert.doesNotMatch(tests,/: write|GITHUB_TOKEN/);
 assert.match(y,/github.repository_id == '1442936296'/);
});

const completeProof=()=>{
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'req-life-12345',operation:'release-calendar-runtime-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
 const code='RELEASE_CALENDAR_SOURCE_INVENTORY_READONLY';
 return {issue:{number:123,state:'open',title:'pc-job',labels:[{name:'pc-job'}],user:{id:327938088},body:JSON.stringify(request)},request,
 result:{schema:'ZGMINI_PC_RESULT_V1',controlRepository:REPO,controlSourceSha:'b'.repeat(40),actualExecutionSha:'b'.repeat(40),requestedSourceSha:request.sourceSha,sourceRepository:request.sourceRepository,sourceBranch:'main',requestId:request.requestId,operation:request.operation,jobId:'run-42-1-seat-3',status:'PASS',code,firstFail:null,exitCode:0,protectedStateUnchanged:true,protectedBeforeSha256:'c'.repeat(64),protectedAfterSha256:'c'.repeat(64),operationalWrites:0,providerCalls:0,d1Writes:0,result:{status:'PASS',code}},
 evidence:{issueNumber:123,requestId:request.requestId,runId:'42',attempt:1,seat:3,jsonVerified:true,txtVerified:true,commentVerified:true,runConcludedSuccessfully:true},intent:{kind:'SINGLE_READONLY_DIAGNOSTIC',requestId:request.requestId}};
};
test('exact verified diagnostic auto-closes after fresh objective read, without second approval',async()=>{
 const proof=completeProof();let writes=0,closed=false;const outcome=await closeVerifiedDiagnostic(proof,async(route,m='GET')=>{if(m==='PATCH'){writes++;closed=true;throw Error('response lost');}return {...proof.issue,state:closed?'closed':'open'};});
 assert.equal(outcome.closed,true);assert.equal(writes,1);
});
test('changed objective and incomplete TXT receipt cannot close a business issue',async()=>{
 const p=completeProof();let writes=0;const api=async(_r,m='GET')=>{if(m!=='GET')writes++;return {...p.issue,body:'new objective'};};
 assert.equal((await closeVerifiedDiagnostic(p,api)).reason,'LIVE_OBJECTIVE_CHANGED');assert.equal(writes,0);
 p.evidence.txtVerified=false;assert.equal((await closeVerifiedDiagnostic(p,api)).closed,false);assert.equal(writes,0);
});

function lifecycleApiFixture({badTxt=false,rerun=false}={}){
 const proof=completeProof();proof.result.seat=3;let closed=false,writes=0,runReads=0;
 const json=JSON.stringify(proof.result);
 const fields=['schema','jobId','requestId','controlRepository','controlSourceSha','sourceRepository','requestedSourceSha','sourceBranch','operation','seat','status','code','firstFail','exitCode','operationalWrites','providerCalls','d1Writes','protectedStateUnchanged','protectedBeforeSha256','protectedAfterSha256','actualExecutionSha'];
 let txt=fields.map(f=>f+'='+String(proof.result[f])).join('\n')+'\n';
 if(badTxt)txt=txt.replace('operationalWrites=0','operationalWrites=1');
 const fence=String.fromCharCode(96).repeat(3),base='results/42-1-seat-3';
 const comment={user:{id:41898282,login:'github-actions[bot]'},body:'<!-- zgmini-pc-result:42:1:3 -->\n'+base+'.json\n'+base+'.txt\n'+fence+'json\n'+json+fence+'\n'+fence+'text\n'+txt+fence};
 const api=async(route,method='GET')=>{
  if(method==='PATCH'){writes++;closed=true;return {};}
  if(route==='actions/runs/42')return {id:42,workflow_id:7,event:'issues',name:'ZGMINI PC Job',head_branch:'main',status:'completed',run_attempt:rerun&&runReads++>0?2:1,conclusion:'success',actor:{id:327938088},repository:repo};
  if(route==='actions/workflows/pc-job.yml')return {id:7};
  if(route==='git/ref/heads/main')return {object:{sha:'d'.repeat(40)}};
  if(route==='actions/runs/42/jobs?per_page=100')return {jobs:[{runner_name:'zgmini-pc-03',name:'public-approved-a',conclusion:'success',labels:['zgmini-pc-control']}]};
  if(route.startsWith('contents/')){
   assert.ok(route.endsWith('?ref='+'d'.repeat(40)));const ext=route.includes('.json?')?'json':'txt',bytes=Buffer.from(ext==='json'?json:txt);
   return {path:base+'.'+ext,size:bytes.length,encoding:'base64',content:bytes.toString('base64'),sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
  }
  if(route.startsWith('issues?'))return [proof.issue];
  if(route.startsWith('issues/123/comments?'))return [comment];
  if(route==='issues/123')return {...proof.issue,state:closed?'closed':'open'};
  throw Error('UNEXPECTED_TEST_ROUTE_'+route);
 };
 return {api,writes:()=>writes};
}
test('workflow-run adapter closes only the exact pinned JSON/TXT objective',async()=>{
 const fixture=lifecycleApiFixture();const out=await runDiagnosticLifecycle(42,fixture.api);
 assert.equal(out.results[0].closed,true);assert.equal(fixture.writes(),1);
});
test('pair mismatch and a run rerun during reads prevent lifecycle writes',async()=>{
 for(const options of [{badTxt:true},{rerun:true}]){
  const fixture=lifecycleApiFixture(options);const out=await runDiagnosticLifecycle(42,fixture.api);
  assert.deepEqual(out.results,[{number:123,closed:false,reason:options.badTxt?'PAIR_FIELD_MISMATCH':'RUN_STATE_CHANGED'}]);assert.equal(fixture.writes(),0);
 }
});
test('duplicate request identity never selects an arbitrary issue',async()=>{
 const fixture=lifecycleApiFixture();
 const api=async(route,method,body)=>{
  const value=await fixture.api(route,method,body);
  if(route.startsWith('issues?'))return [...value,{...value[0],number:124}];
  return value;
 };
 const out=await runDiagnosticLifecycle(42,api);
 assert.deepEqual(out.results,[{closed:false,seat:3,reason:'AMBIGUOUS_REQUEST_ID'}]);
 assert.equal(fixture.writes(),0);
});
test('multiple authenticated diagnostic receipts block closure, including conflicting content',async()=>{
 const fixture=lifecycleApiFixture();
 const api=async(route,method,body)=>{
  const value=await fixture.api(route,method,body);
  if(route.startsWith('issues/123/comments?'))return [...value,{...value[0],body:value[0].body+' conflicting'}];
  return value;
 };
 const out=await runDiagnosticLifecycle(42,api);
 assert.deepEqual(out.results,[{number:123,closed:false,reason:'AMBIGUOUS_BOT_RECEIPT'}]);
 assert.equal(fixture.writes(),0);
});
test('foreign diagnostic marker is ignored but a missing authenticated receipt is reported',async()=>{
 for(const missing of [false,true]){
  const fixture=lifecycleApiFixture();
  const api=async(route,method,body)=>{
   const value=await fixture.api(route,method,body);
   if(route.startsWith('issues/123/comments?')){
    const foreign={...value[0],user:{id:123,login:'foreign-user'}};
    return missing?[foreign]:[foreign,...value];
   }
   return value;
  };
  const out=await runDiagnosticLifecycle(42,api);
  if(missing){assert.equal(out.results[0].reason,'BOT_RECEIPT_NOT_VERIFIED');assert.equal(fixture.writes(),0);}
  else{assert.equal(out.results[0].closed,true);assert.equal(fixture.writes(),1);}
 }
});

test('unknown merge metadata and confirmed conflict are never reported green',()=>{
 const green=[{status:'completed',conclusion:'success'}];
 for(const behind of [0,2]){
  assert.equal(classifyPullRequest({...pr(),mergeable:null},{behind_by:behind},green).reason,'MERGE_METADATA_PENDING_RECONCILE');
  assert.equal(classifyPullRequest({...pr(),mergeable:false},{behind_by:behind},green).reason,'CONFLICT_FILES_NEED_RESOLUTION');
 }
});
test('skipped or neutral checks alone are not successful CI evidence',()=>{
 for(const conclusion of ['neutral','skipped']){
  const checks=[{status:'completed',conclusion}];
  assert.equal(classifyPullRequest(pr(),{behind_by:0},checks).reason,'CHECKS_REQUIRE_ATTENTION');
  assert.equal(classifyPullRequest({...pr(),draft:true},{behind_by:0},checks).reason,'DRAFT_KEEP');
  assert.equal(classifyPullRequest(pr(),{behind_by:0},[...checks,{status:'completed',conclusion:'success'}]).reason,'CHECKS_PASS');
 }
});
