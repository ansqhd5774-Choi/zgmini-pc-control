// Only the changed postcheck-recovery behavior is included in existing focused CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {classifyMaintenancePostcheckLink as classify,summarizeMaintenancePublicPostcheckLedger as publicLedger,readExistingPublicPostcheckReport as existingReport,verifyMaintenanceOriginalPostcheck as originalProof,selectMaintenancePostcheckRun as selectRun} from '../tools/maintenance-contract.mjs';
import {applyApprovedUpdate} from '../tools/maintenance-apply.mjs';
import {createPostcheckReadBudget} from '../tools/update.mjs';
const id='pc-update-11111111-1111-4111-8111-111111111111';
const source='a'.repeat(40);
const created='2026-11-25T01:00:00Z';
const issue=()=>({number:42,title:`PC Update ${id} postcheck`,
 user:{login:'ansqhd5774-Choi'},created_at:created,
 labels:[{name:'pc-job'}],
 body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',
  requestId:id+'-postcheck',chatId:'chat-test',operation:'core-status',
  sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:source})});
const run=(overrides={})=>({id:777,event:'issues',name:'ZGMINI PC Job',
 display_title:`PC Update ${id} postcheck`,created_at:'2026-11-25T01:00:02Z',
 status:'completed',conclusion:'success',...overrides});
const job=(overrides={})=>({id:888,run_id:777,name:'approved-pc-job',
 status:'completed',conclusion:'success',steps:[
  {name:'Execute fixed host allowlist entry',conclusion:'success'},
  {name:'Upload sanitized TXT JSON and issue result',conclusion:'success'}],
 ...overrides});
const obs=(overrides={})=>({requestId:id,issueNumber:42,operation:'core-status',
 sourceBranch:'main',sourceSha:source,issue:issue(),runs:[run()],jobs:[job()],...overrides});
const result=(arg)=>classify(obs(arg));


const previous='c'.repeat(40),target='b'.repeat(40);
const request={requestId:'pc-update-simulation-0001',installedSha:previous,targetSha:target};
function fixture(overrides={}) {
  const events=[],records=new Map();let installed=previous,paused=false,oldRunning=true;
  const port={
    fingerprint:x=>JSON.stringify(x),
    read:async id=>records.get(id),
    persist:async x=>{records.set(x.requestId,structuredClone(x));events.push('ledger:'+x.phase);},
    inspect:async()=>({installedSha:installed,insideRunnerTree:false,githubActions:false}),
    validate:async()=>events.push('validate'),stage:async()=>events.push('stage'),
    pauseIntake:async()=>{paused=true;events.push('pause');},
    waitForDrain:async()=>events.push('drain'),backup:async()=>events.push('backup'),
    stopOwnSupervisor:async()=>{oldRunning=false;events.push('stop');},
    switchVersion:async()=>{installed=target;events.push('switch');},
    reconnect:async()=>events.push('reconnect'),
    resumeIntake:async()=>{paused=false;events.push('resume');},
    reconcileBacklog:async()=>events.push('replay-missed-issues'),
    postcheck:async()=>({status:'PASS',actualExecutionSha:target,
      protectedStateUnchanged:true,runnerSetVerified:true,postSourceVerified:true}),
    verifyPrevious:async()=>installed===previous&&oldRunning,
    verifyRestoredPrevious:async sha=>installed===sha&&oldRunning,
    verifyBackup:async()=>true,
    restore:async()=>{installed=previous;events.push('restore');},
    reconnectPrevious:async()=>{oldRunning=true;events.push('reconnectPrevious');},
    inspectAfterUncertain:async()=>({actualControllerSha:installed,workflowState:paused?'disabled_manually':'active'}),
    ...overrides
  };
  return {port,events,records,get installed(){return installed;},get paused(){return paused;}};
}


test('missing comment can read only the existing authenticated Public A result JSON',()=>{
 const liveIssue=issue();liveIssue.user.id=327938088;
 const rr=run({run_attempt:1,path:'.github/workflows/pc-job.yml',head_branch:'main',
  repository:{id:1442936296},head_repository:{id:1442936296},
  actor:{id:327938088,login:'ansqhd5774-Choi'}});
 const jj=job({name:'public-approved-a',runner_name:'zgmini-pc-03',steps:[
  {name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'success'},
  {name:'Execute fixed host allowlist entry',status:'completed',conclusion:'success'},
  {name:'Upload sanitized TXT JSON and issue result',status:'completed',conclusion:'failure'}]});
 const input=obs({issue:liveIssue,runs:[rr],jobs:[jj]});
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-777-1-seat-3',
  requestId:id+'-postcheck',operation:'core-status',seat:3,status:'PASS',
  code:'PUBLIC_RESULT_CODE_REDACTED',actualExecutionSha:'b'.repeat(40),
  reportTransfer:{status:'SUMMARY_ONLY',code:'PUBLIC_REPOSITORY_REDACTED'}};
 const rel='results/777-1-seat-3.json';
 const asFile=(value)=>{const b=Buffer.from(JSON.stringify(value));
  return {type:'file',path:rel,encoding:'base64',size:b.length,content:b.toString('base64'),
   sha:createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};};
 const calls=[];
 const readContent=p=>{calls.push(p);return asFile(report);};
 const candidate=existingReport(input,{readContent});
 assert.deepEqual(candidate,{report,runId:777,jobId:888});assert.deepEqual(calls,[rel]);
 // The local verifier remains necessary, even for a valid immutable JSON.
 assert.equal(publicLedger({publicReport:candidate.report}).postSourceVerified,false);
 for(const mutate of [
  x=>x.issue.user.id=123,x=>x.issue.pull_request={},
  x=>x.runs[0].actor.id=123,x=>x.runs[0].repository.id=123,
  x=>x.runs[0].run_attempt=2,x=>x.runs[0].path='.github/workflows/other.yml',
  x=>x.runs.push({...rr,id:999}),x=>x.jobs[0].runner_name='external',
  x=>x.jobs[0].steps[0].conclusion='failure',x=>x.jobs[0].steps[1].conclusion='failure',
  x=>x.jobs[0].status='in_progress'
 ]){
  const changed=structuredClone(input);mutate(changed);
  assert.equal(existingReport(changed,{readContent}),null);
 }
 assert.deepEqual(calls,[rel]);
 for(const changed of [{...asFile(report),sha:'0'.repeat(40)},
  {...asFile(report),path:'results/unrelated.json'},asFile({...report,jobId:'run-777-1-seat-2'}),
  asFile({...report,status:'FAIL'})]){
  assert.equal(existingReport(input,{readContent:()=>changed}),null);
 }
 assert.equal(existingReport(input,{readContent:()=>{throw Error('missing');}}),null);
});
test('numbered workflow run-name binds to exact postcheck Issue and authenticated workflow',()=>{
 const rr=run({display_title:'ZGMINI PC Job issue #42',path:'.github/workflows/pc-job.yml',
  head_branch:'main',repository:{id:1442936296},head_repository:{id:1442936296},
  actor:{id:327938088,login:'ansqhd5774-Choi'}});
 const jj=job({name:'public-approved-a',runner_name:'zgmini-pc-03'});
 assert.equal(result({runs:[rr],jobs:[jj]}).state,'UPLOAD_MISSING');
 for(const change of [
  {display_title:'ZGMINI PC Job issue #420'},
  {path:'.github/workflows/unrelated.yml'},
  {head_branch:'other'},
  {repository:{id:1}},
  {head_repository:{id:1}},
  {actor:{id:1,login:'ansqhd5774-Choi'}},
  {actor:{id:327938088,login:'other'}},
  {event:'push'}
 ]){
  assert.equal(result({runs:[{...rr,...change}],jobs:[jj]}).state,'NO_RUN');
 }
 assert.equal(result({runs:[rr,{...rr,id:999}],jobs:[jj]}).code,
  'POSTCHECK_RUN_IDENTITY_AMBIGUOUS');
});
test('Receiver lookup and classifier use the same numbered Run name binding',()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('../tools/update.mjs',import.meta.url)),'utf8');
 assert.match(src,/matchesMaintenancePostcheckRunTitle\(r,liveIssue\)/);
});
test('original durable ledger identifies actual successful Public A despite two deliveries and no public result',()=>{
 const liveIssue=issue();liveIssue.user.id=327938088;
 const rr=run({display_title:'ZGMINI PC Job issue #42',run_attempt:1,
  path:'.github/workflows/pc-job.yml',head_branch:'main',
  repository:{id:1442936296},head_repository:{id:1442936296},
  actor:{id:327938088,login:'ansqhd5774-Choi'}});
 const jj=job({name:'public-approved-a',runner_name:'zgmini-pc-03',steps:[
  {name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'success'},
  {name:'Execute fixed host allowlist entry',status:'completed',conclusion:'success'},
  {name:'Upload sanitized TXT JSON and issue result',status:'completed',conclusion:'failure'}]});
 const controllerSha='b'.repeat(40);
 const ledger={payloadSha:createHash('sha256').update(JSON.stringify(JSON.parse(liveIssue.body))).digest('hex'),
  report:{schema:'ZGMINI_PC_RESULT_V1',jobId:'run-777-1-seat-3',
   requestId:id+'-postcheck',operation:'core-status',seat:3,
   sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',
   requestedSourceSha:source,controlSourceSha:controllerSha,actualExecutionSha:controllerSha,
   status:'PASS',code:'CORE_READONLY_DIAGNOSIS',firstFail:null,
   protectedStateUnchanged:true,result:{private:'not exported'}}};
 const runs=[{...rr,id:999},rr];
 assert.equal(selectRun(runs),null);
 const selected=selectRun(runs,{verifiedRunId:777});
 const input={ledger,issue:liveIssue,run:selected,jobs:[jj],requestId:id,
  issueNumber:42,operation:'core-status',sourceBranch:'main',sourceSha:source,controllerSha};
 const verified=originalProof(input);
 assert.equal(verified.status,'LOCAL_RESULT_MATCHED');
 assert.equal(verified.runId,777);assert.equal(verified.jobId,888);
 assert.equal(JSON.stringify(verified).includes('private'),false);
 for(const mutate of [
  x=>x.ledger.report.reused=true,x=>x.ledger.report.protectedStateUnchanged=false,
  x=>x.ledger.payloadSha='0'.repeat(64),x=>x.ledger.report.actualExecutionSha='c'.repeat(40),
  x=>x.run.id=999,x=>x.run.run_attempt=2,x=>x.run.actor.id=123,
  x=>x.run.path='.github/workflows/unrelated.yml',
  x=>x.issue.number=43,x=>x.jobs[0].runner_name='zgmini-pc-05',
  x=>x.jobs[0].steps[0].conclusion='failure',x=>x.jobs[0].steps[1].conclusion='failure',
  x=>x.jobs[0].status='in_progress',x=>x.ledger.report.status='FAIL'
 ]){
  const altered=structuredClone(input);mutate(altered);
  assert.equal(originalProof(altered).status,'LOCAL_RESULT_UNVERIFIED');
 }
});
test('bounded existing postcheck reads do not fail immediately on a comment outage or issue a second request',()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('../tools/update.mjs',import.meta.url)),'utf8');
 const start=src.indexOf('for(let n=0;n<100;n++){',src.indexOf('postcheck:async()=>{'));
 const end=src.indexOf('  verifyBackup:async()=>{',start),block=src.slice(start,end);
 assert.match(block,/catch\{commentReadFailed=true;\}/);
 assert.match(block,/readExistingPublicPostcheckReport\(/);
 assert.match(block,/if\(publicSafeReceipt&&!publicLocalAttested\)continue/);
 assert.match(block,/if\(commentBudget\.exhausted\(\)\)break/);
 assert.match(block,/await wait\(Math\.min\(3000,commentBudget\.remainingMs\(\)\)\)/);
 assert.match(block,/observation=lookupPostcheckRunAndJobs\(\)/);
 assert.match(block,/if\(!observationAttempted\)/);
 assert.doesNotMatch(block,/github\('issues','POST'|workflow_dispatch/);
});

test('ambiguous network timeout does not kill a possibly running postcheck',async()=>{
 const f=fixture({postcheck:async()=>{throw Object.assign(Error('unknown'),{code:'POSTCHECK_OUTCOME_UNKNOWN'});}});
 const r=await applyApprovedUpdate(request,f.port);
 assert.equal(r.status,'RECOVERY_REQUIRED');assert.ok(!f.events.includes('restore'));
 assert.equal(r.next,'RECONCILE_POSTCHECK_AND_ACTUAL_INSTALL_BEFORE_ANY_RETRY');
 assert.equal(r.installationState,'UNVERIFIED');
 assert.equal(r.postcheckState,'OUTCOME_UNKNOWN');
 assert.equal(r.reportDeliveryState,'UNVERIFIED');
 assert.equal(r.installationRetryAllowed,false);
 assert.equal(r.reconciliationScope,'EXISTING_REQUEST_READ_ONLY');
});


test('consecutive comment failures share a single bounded read budget without limiting normal polling',()=>{
 let time=0;const b=createPostcheckReadBudget(()=>time);
 assert.equal(b.remainingMs(),60000);
 for(let n=0;n<100;n++){time+=100000;b.succeeded();assert.equal(b.exhausted(),false);}
 b.failed();assert.equal(b.exhausted(),false);
 time+=10000;b.failed();assert.equal(b.remainingMs(),50000);
 assert.equal(b.exhausted(),false);
 b.failed();assert.equal(b.exhausted(),true);
 b.succeeded();assert.equal(b.exhausted(),false);assert.equal(b.remainingMs(),60000);
 b.failed();time+=59999;assert.equal(b.remainingMs(),1);assert.equal(b.exhausted(),false);
 time+=1;assert.equal(b.remainingMs(),0);assert.equal(b.exhausted(),true);
 b.succeeded();assert.equal(b.exhausted(),false);
});

test('read failures after a switched Controller do not cause automatic rollback',async()=>{
 for(const [error,expected] of [
  [Error('unavailable'),'UPDATE_POSTCHECK_FAILED'],
  [Object.assign(Error('timeout'),{code:'ETIMEDOUT'}),'UPDATE_POSTCHECK_ETIMEDOUT'],
  [Object.assign(Error('missing'),{code:'ENOENT'}),'UPDATE_POSTCHECK_ENOENT'],
  [Object.assign(Error('inventory'),{code:'RUNNER_INVENTORY_UNVERIFIED'}),'RUNNER_INVENTORY_UNVERIFIED']
 ]){
  const f=fixture({postcheck:async()=>{throw error;}});
  const r=await applyApprovedUpdate(request,f.port);
  assert.equal(r.status,'RECOVERY_REQUIRED');
  assert.equal(r.code,'POSTCHECK_OUTCOME_UNKNOWN');
  assert.equal(r.postcheckObservationFailureCode,expected);
  assert.equal(r.installationRetryAllowed,false);
  assert.equal(f.installed,target);
  assert.equal(f.events.includes('restore'),false);
 }
});
test('confirmed negative diagnostic and terminal execution failure still use rollback',async()=>{
 for(const postcheck of [
  async()=>({status:'FAIL',actualExecutionSha:target}),
  async()=>{throw Object.assign(Error('confirmed'),{code:'POSTCHECK_EXECUTION_FAILED_VERIFIED',
   postcheckFailureEvidence:{issueNumber:42,runId:777,jobId:888,runnerName:'zgmini-pc-03'}});}
 ]){
  const f=fixture({postcheck});const r=await applyApprovedUpdate(request,f.port);
  assert.equal(r.status,'ROLLED_BACK');
  assert.equal(f.installed,previous);
  assert.equal(f.events.includes('restore'),true);
 }
});
test('public receipt is locally attested before reconnect and protection reads',()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('../tools/update.mjs',import.meta.url)),'utf8');
 const start=src.indexOf('for(const {result,source:receiptSource,localProof} of reports){');
 const block=src.slice(start,src.indexOf('// Existing request only:',start));
 const admission=block.indexOf('if(publicSafeReceipt&&!publicLocalAttested)continue;');
 assert.ok(start>0&&admission>0);
 for(const read of ['await waitForReconnect','protectedSnapshot()','apiRunners()'])
  assert.ok(block.indexOf(read)>admission,read);
});
