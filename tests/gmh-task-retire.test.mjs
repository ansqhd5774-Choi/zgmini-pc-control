import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {
 authorize,retire,equivalentDefinition,OPERATION,REQUEST_SCHEMA,TASK,
 PROTECTED_TASK,PINS,nativeIO,GMH_TASK_HASH_SCRIPT,decodeNativeTaskSnapshot
} from '../tools/gmh-task-retire-once.mjs';
import {sanitizeGmhRetireResult} from '../tools/gmh-task-retire-report.mjs';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

test('production Windows adapter can be constructed without task mutation',()=>{
 const ports=nativeIO();
 for(const name of ['acquire','claim','read','backup','disable','release'])assert.equal(typeof ports[name],'function');
});
test('production Task hash works in Windows PowerShell with the built-in h alias present',{skip:process.platform!=='win32'},()=>{
 const text='<Task><Settings><Enabled>true</Enabled></Settings></Task>';
 const script=`$ErrorActionPreference='Stop';${GMH_TASK_HASH_SCRIPT};if(!(Get-Alias h)){throw 'Missing standard alias'};Get-GmhTaskDefinitionHash('${text}')`;
 const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{encoding:'utf8',windowsHide:true,timeout:20000});
 assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),sha(Buffer.from(text)));
});

const sha=b=>createHash('sha256').update(b).digest('hex');
test('production read protocol yields the exact XML bytes used by backup and definition CAS',()=>{
 const xml='<Task><Settings><Enabled>true</Enabled></Settings></Task>';
 const row={xmlBase64:Buffer.from(xml).toString('base64'),xmlSha256:sha(Buffer.from(xml))};
 const actual=decodeNativeTaskSnapshot({target:row,protected:row});
 assert.equal(actual.target.xml,xml);assert.equal(actual.protected.xml,xml);
 assert.throws(()=>decodeNativeTaskSnapshot({target:{...row,xmlSha256:'0'.repeat(64)},protected:row}),{code:'GMH_RETIRE_XML_HASH_STOP'});
 assert.throws(()=>decodeNativeTaskSnapshot({target:{...row,xmlBase64:'invalid!'},protected:row}),{code:'GMH_RETIRE_XML_ENCODING_STOP'});
});
function fixture(){
 const requestId='a0000000-0000-4000-8000-000000000001';
 const chatId='b0000000-0000-4000-8000-000000000002';
 const manifest={
  schema:'ZGMINI_GMH_TASK_RETIRE_APPROVAL_V1',status:'APPROVED_B',
  scope:'W03_GMH_EXACT_TASK_REPLACED_RETIRE',requestId,
  controlSourceSha:'b'.repeat(40),taskName:TASK,taskXmlSha256:PINS.xml,
  actionSha256:PINS.action,principalSha256:PINS.principal,taskEnabled:true,taskState:'Ready',
  actionCount:1,triggerCount:1,runningInstances:0,sourceProcesses:0,
  protectedTaskName:PROTECTED_TASK,protectedTaskXmlSha256:PINS.protectedSchtasksXml,
  protectedTaskEnabled:false,protectedEntrySha256:PINS.protectedEntry,
  helperSha256:PINS.helper,cycleSha256:PINS.cycle,maxDisables:1,
  allowProviderCalls:false,allowSourceWrites:false,allowDatabaseWrites:false,
  allowOtherTaskChanges:false,allowScheduleChanges:false
 };
 const bytes=Buffer.from(JSON.stringify(manifest));
 const request={schema:REQUEST_SCHEMA,requestId,chatId,operation:OPERATION,
  controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  approvalManifestPath:'approvals/gmh-task-retire/exact-task-stop.json',
  approvalManifestSha256:sha(bytes)};
 const env={GITHUB_REPOSITORY:request.controlRepository,GITHUB_EVENT_NAME:'issues',
  GITHUB_EVENT_ACTION:'opened',GITHUB_RUN_ATTEMPT:'1',GITHUB_ACTOR:'ansqhd5774-Choi',
  GITHUB_SHA:'a'.repeat(40),ZGMINI_CONTROL_SHA:'c'.repeat(40),GITHUB_RUN_ID:'123'};
 const event={repository:{id:1442936296,full_name:env.GITHUB_REPOSITORY,private:false,owner:{id:327938088,login:env.GITHUB_ACTOR}},
  sender:{id:327938088,login:env.GITHUB_ACTOR},issue:{number:100,title:OPERATION,
   user:{id:327938088,login:env.GITHUB_ACTOR},labels:[{name:'pc-writer-b-install'}],
   body:JSON.stringify(request)}};
 const before='<Task><Settings><Enabled>true</Enabled><Hidden>true</Hidden></Settings><Actions><Exec>fixed</Exec></Actions></Task>';
 const after='<Task><Settings><Enabled>false</Enabled><Hidden>true</Hidden></Settings><Actions><Exec>fixed</Exec></Actions></Task>';
 const protectedXmlSha256='d'.repeat(64),others='e'.repeat(64);
 const seen=[];let disabled=false,reads=0;
 const marketTask=()=>({status:'PASS',taskEnabled:false,taskXmlSha256:PINS.protectedSchtasksXml,entryFileSha256:PINS.protectedEntry});
 const read=()=>{
  reads++;
  return {target:{enabled:!disabled,state:disabled?'Disabled':'Ready',
    xmlSha256:disabled?sha(after):PINS.xml,xml:disabled?after:before,
    actionSha256:PINS.action,principalSha256:PINS.principal,actionCount:1,
    triggerCount:1,runningInstances:0,sourceProcesses:0},
   protected:{enabled:false,xmlSha256:protectedXmlSha256},
   otherTaskDefinitionsSha256:others};
 };
 const io={
  acquire:async()=>{seen.push('acquire');return {fd:1};},
  claim:async()=>{seen.push('claim');},
  backup:async(bytes,id)=>{seen.push('backup');assert.equal(bytes.toString(),before);return PINS.xml;},
  read,
  disable:async()=>{seen.push('disable');disabled=true;},
  release:async(lock,id,retain)=>{seen.push('release:'+retain);}
 };
 const digest=bytes=>bytes.toString()===before?PINS.xml:sha(bytes);
 const proof=()=>authorize({event,env,manifestBytes:bytes});
 return {request,manifest,event,env,bytes,io,digest,seen,proof,read,marketTask,
  setDisabled:v=>{disabled=v;},getReads:()=>reads,before,after};
}

test('exact approved retirement backs up before disabling and preserves all protected state',async()=>{
 const f=fixture(),r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 console.log('GMH_RETIRE_SUCCESS_FIXTURE',JSON.stringify(r));
 assert.equal(r.status,'PASS',JSON.stringify(r));assert.equal(r.taskDisabled,true);
 assert.equal(r.controlSha,f.env.ZGMINI_CONTROL_SHA);assert.equal(r.taskChanges,1);
 assert.equal(r.protectedTaskUnchanged,true);assert.equal(r.runningInstancesBefore,0);
 assert.equal(r.sourceProcessesBefore,0);assert.equal(r.noFutureHttpGuaranteed,false);
 assert.deepEqual(f.seen,['acquire','claim','backup','disable','release:false']);
 const safe=sanitizeGmhRetireResult(r,f.request,f.env);
 console.log('GMH_RETIRE_SANITIZED_FIXTURE',JSON.stringify({safe,request:f.request,env:{sha:f.env.GITHUB_SHA},pins:PINS}));
 assert.equal(safe.status,'PASS');assert.equal(safe.taskDisabled,true);
});

for(const [name,mutate] of Object.entries({
 actor:f=>f.env.GITHUB_ACTOR='other',
 retry:f=>f.env.GITHUB_RUN_ATTEMPT='2',
 title:f=>f.event.issue.title='pc-job',
 manifestHash:f=>{f.request.approvalManifestSha256='a'.repeat(64);f.event.issue.body=JSON.stringify(f.request);},
 wrongTarget:f=>{f.manifest.taskName='ZGMINI-PC-Local-Core';f.bytes=Buffer.from(JSON.stringify(f.manifest));f.request.approvalManifestSha256=sha(f.bytes);f.event.issue.body=JSON.stringify(f.request);},
 wrongAction:f=>{f.manifest.actionSha256='b'.repeat(64);f.bytes=Buffer.from(JSON.stringify(f.manifest));f.request.approvalManifestSha256=sha(f.bytes);f.event.issue.body=JSON.stringify(f.request);},
 wrongProtectedTask:f=>{f.manifest.protectedTaskXmlSha256='f'.repeat(64);f.bytes=Buffer.from(JSON.stringify(f.manifest));f.request.approvalManifestSha256=sha(f.bytes);f.event.issue.body=JSON.stringify(f.request);}
}))test('reject authorization '+name,()=>{const f=fixture();mutate(f);assert.throws(()=>f.proof());assert.deepEqual(f.seen,[]);});

for(const [name,change] of Object.entries({
 busy:{runningInstances:1},detachedProcess:{sourceProcesses:1},
 wrongXml:{xmlSha256:'f'.repeat(64)},wrongAction:{actionSha256:'f'.repeat(64)},
 wrongPrincipal:{principalSha256:'f'.repeat(64)},disabled:{enabled:false},
 protectedTaskEnabled:{protectedEnabled:true},wrongTaskState:{state:'Running'},
 extraTrigger:{triggerCount:2}
}))test('preflight '+name+' stops without disabling',async()=>{
 const f=fixture(),orig=f.io.read;
 f.io.read=()=>{const v=orig();Object.assign(v.target,change);if(Object.hasOwn(change,'protectedEnabled'))v.protected.enabled=change.protectedEnabled;return v;};
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.status,'PREFLIGHT_STOP');assert.equal(f.seen.includes('disable'),false);
});

test('changed helper or cycle source stops before claim',async()=>{
 const f=fixture(),r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>false});
 assert.equal(r.status,'PREFLIGHT_STOP');assert.equal(f.seen.includes('claim'),false);
});

test('backup failure stops and releases shared lock without effect',async()=>{
 const f=fixture();f.io.backup=async()=>null;
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.status,'PREFLIGHT_STOP');assert.equal(f.seen.includes('disable'),false);
 assert.equal(f.seen.at(-1),'release:false');
});

test('drift immediately before effect prevents disable',async()=>{
 const f=fixture(),orig=f.io.read;let n=0;
 f.io.read=()=>{const v=orig();if(++n===2)v.target.sourceProcesses=1;return v;};
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.code,'GMH_RETIRE_PRE_DISABLE_DRIFT_STOP');
 assert.equal(f.seen.includes('disable'),false);
});

test('ambiguous disable does not retry or auto re-enable',async()=>{
 const f=fixture();f.io.disable=async()=>{f.seen.push('disable');throw Error('timeout');};
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(f.seen.filter(x=>x==='disable').length,1);
 assert.equal(f.seen.at(-1),'release:true');
});

test('postcheck catches a change to any other scheduled task',async()=>{
 const f=fixture(),orig=f.io.read;let n=0;
 f.io.read=()=>{const v=orig();if(++n===3)v.otherTaskDefinitionsSha256='f'.repeat(64);return v;};
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.taskDisabled,false);
 assert.equal(f.seen.filter(x=>x==='disable').length,1);
});

test('definition comparison allows only the Enabled setting to change',()=>{
 const f=fixture();assert.equal(equivalentDefinition(f.before,f.after),true);
 assert.equal(equivalentDefinition(f.before,f.after.replace('fixed','changed')),false);
 assert.equal(equivalentDefinition('<bad/>','<bad/>'),false);
});

test('lock release uncertainty downgrades effect readback without replay',async()=>{
 const f=fixture();f.io.release=async()=>{throw Error('lock release failed');};
 const r=await retire(f.proof(),f.io,{digest:f.digest,marketTask:f.marketTask,verifySource:()=>true});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.taskDisabled,true);
 assert.equal(r.code,'GMH_RETIRE_LOCK_RELEASE_UNVERIFIED');
 assert.equal(r.disableAttempted,true);
 assert.equal(f.seen.filter(x=>x==='disable').length,1);
 const safe=sanitizeGmhRetireResult(r,f.request,f.env);
 assert.equal(safe.status,'STATE_UNKNOWN');assert.equal(safe.taskDisabled,true);
 assert.equal(safe.taskChanges,1);assert.equal(safe.lockReleased,false);
});

test('PowerShell read-only preflight exposes only fixed stage codes and exact root path',()=>{
 const source=readFileSync(new URL('../tools/gmh-task-retire-once.mjs',import.meta.url),'utf8');
 const paths=[...source.matchAll(/GetFolder\('(\\+)'\)/g)].map(x=>x[1].length);
 assert.deepEqual(paths,[1,1]);
 for(const required of [
  "$stage='TASK_SCHEDULER_CONNECT'",
  "$stage='TASK_FOLDER_READ'",
  "$stage='TARGET_TASK_READ'",
  "$stage='PROTECTED_TASK_READ'",
  "$stage='TARGET_XML_READ'",
  "$stage='PROTECTED_XML_READ'",
  "$stage='SOURCE_PROCESS_READ'",
  "$stage='OTHER_TASK_XML_READ'",
  "code=('GMH_RETIRE_READ_'+$stage+'_FAILED')",
  'GMH_RETIRE_POWERSHELL_EXIT_STOP',
  'GMH_RETIRE_POWERSHELL_READ_CODE_STOP'
 ])assert.ok(source.includes(required),required);
 assert.doesNotMatch(source,/process\.stderr\.write\([^\n]*(?:stdout|stderr|CommandLine|Exception)/);
});

test('manifest raw-byte mismatch is a fixed request rejection, not an unclassified setup failure',()=>{
 const f=fixture();
 f.request.approvalManifestSha256='a'.repeat(64);
 f.event.issue.body=JSON.stringify(f.request);
 assert.throws(()=>f.proof(),e=>e?.code==='GMH_RETIRE_REQUEST_STOP');
 assert.deepEqual(f.seen,[]);
});
test('entry preflight maps non-domain exceptions to fixed stage codes only',()=>{
 const source=readFileSync(new URL('../tools/gmh-task-retire-once.mjs',import.meta.url),'utf8');
 const start=source.indexOf('export async function entry(');
 const end=source.indexOf('\nif(process.argv[1]',start);
 assert.ok(start>=0&&end>start);
 const body=source.slice(start,end);
 for(const stage of [
  'PLATFORM','CONTROL_SHA','CHECKOUT_HEAD','REQUEST_PARSE','MANIFEST_PATH_READ',
  'REQUEST_AND_OWNER_AUTHORIZATION','MANIFEST_RAW_HASH','APPROVAL_ANCESTRY',
  'APPROVED_BASE_REVIEWED_FILES','CHECKOUT_REVIEWED_FILES','EXACT_TASK_PREFLIGHT_AND_RETIRE'
 ])assert.ok(body.includes("stage='"+stage+"'"),stage);
 assert.ok(body.includes("const code='GMH_RETIRE_ENTRY_'+stage+'_STOP';"));
 assert.ok(body.includes("if(/^GMH_RETIRE_[A-Z0-9_]{3,100}$/.test(e?.code??''))throw e;"));
 assert.doesNotMatch(body,/console\.(?:log|error)\(e\.(?:message|stack)|JSON\.stringify\(e\)/);
});

test('CLI reports fixed safe codes for event read, JSON parse, entry and receipt write stages',()=>{
 const source=readFileSync(new URL('../tools/gmh-task-retire-once.mjs',import.meta.url),'utf8');
 const cli=source.slice(source.indexOf("if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){"));
 for(const required of [
  "let result,stage='EVENT_PATH_READ'",
  "stage='EVENT_JSON_PARSE'",
  "stage='ENTRY_EXECUTION'",
  "GMH_RETIRE_CLI_'+stage+'_STOP'",
  "GMH_RETIRE_CLI_RESULT_WRITE_STOP",
  "retry:'NO_REPLAY'"
 ])assert.ok(cli.includes(required),required);
 assert.doesNotMatch(cli,/process\.stderr\.write\([^\n]*(?:e\.message|e\.stack|stderr|CommandLine)/);
});

test('reporter rejects fabricated success',()=>{
 const f=fixture();
 assert.equal(sanitizeGmhRetireResult({status:'PASS',code:'GMH_EXACT_TASK_DISABLED_READBACK_VERIFIED',taskDisabled:true},f.request,f.env).status,'STATE_UNKNOWN');
});

test('dedicated public GMH workflow uses exact identities, Main ancestry and shared B serialization without widening private B',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/pc-gmh-exact-retire-once.yml',import.meta.url),'utf8');
 const privateWriter=readFileSync(new URL('../.github/workflows/pc-writer-b-source-once.yml',import.meta.url),'utf8');
 for(const required of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  "github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'",
  "github.event.repository.private == false",
  "github.event.repository.id == 1442936296",
  "github.event.repository.owner.id == 327938088",
  "github.actor_id == 327938088",
  "github.event.sender.id == 327938088",
  "github.event.issue.user.id == 327938088",
  "github.ref == 'refs/heads/main'",
  "github.event.issue.title == '"+OPERATION+"'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  'group: zgmini-writer-source-b-one-at-a-time',
  'cancel-in-progress: false',
  'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
  'fetch-depth: 0',
  'ref: refs/heads/main',
  'GITHUB_EVENT_ACTION: ${{ github.event.action }}',
  'ZGMINI_CONTROL_SHA: ${{ steps.control.outputs.commit }}',
  'gmh-task-retire-once.mjs',
  'gmh-task-retire-report.mjs'
 ])assert.ok(workflow.includes(required),required);
 assert.doesNotMatch(workflow,/workflow_dispatch:|schedule:/);
 assert.ok(!workflow.includes('ref: ${{ github.sha }}'));
 assert.ok(!privateWriter.includes("github.event.issue.title == '"+OPERATION+"'"));
 assert.ok(!privateWriter.includes('gmh-task-retire-once.mjs'));
});
test('authorization rejects Private visibility, wrong immutable repository ID and wrong Owner ID',()=>{
 for(const mutate of [
  f=>{f.event.repository.private=true;},
  f=>{f.event.repository.id=1;},
  f=>{f.event.repository.owner.id=1;},
  f=>{f.event.sender.id=1;},
  f=>{f.event.issue.user.id=1;}
 ]){
  const f=fixture();mutate(f);assert.throws(()=>f.proof());
  assert.deepEqual(f.seen,[]);
 }
});

test('unverified receipt does not assert zero task changes or protected state',()=>{
 const f=fixture();
 const safe=sanitizeGmhRetireResult(null,f.request,f.env);
 assert.equal(safe.status,'STATE_UNKNOWN');
 for(const key of ['taskDisabled','taskChanges','protectedTaskUnchanged','providerCalls','sourceWrites','sqliteWrites','d1Writes'])assert.equal(safe[key],null,key);
 assert.equal(safe.retry,'NO_REPLAY');
});
test('attempted but unverified disable preserves uncertainty',()=>{
 const f=fixture();
 const raw={requestId:f.request.requestId,controlSha:f.env.ZGMINI_CONTROL_SHA,status:'STATE_UNKNOWN',code:'GMH_RETIRE_POSTCHECK_STOP',disableAttempted:true,providerCalls:0,sourceWrites:0,sqliteWrites:0,d1Writes:0,noFutureHttpGuaranteed:false};
 const safe=sanitizeGmhRetireResult(raw,f.request,f.env);
 assert.equal(safe.disableAttempted,true);
 for(const key of ['taskDisabled','taskChanges','protectedTaskUnchanged','lockReleased'])assert.equal(safe[key],null,key);
 const stopped=sanitizeGmhRetireResult({...raw,status:'PREFLIGHT_STOP',disableAttempted:false,taskDisabled:false,taskChanges:0},f.request,f.env);
 assert.equal(stopped.status,'PREFLIGHT_STOP');
 assert.equal(stopped.taskChanges,0);
});
