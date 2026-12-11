import test from 'node:test';
import assert from 'node:assert/strict';
import {
 ACTIVE_TASK_NAMES,sanitizeActiveTaskActionFingerprints,inspectActiveTaskActionFingerprintsReadonly
} from '../controller/active-task-action-fingerprint-readonly.mjs';

const sha='a'.repeat(64);
function raw(overrides={}){
 return {schema:'ZGMINI_ACTIVE_TASK_ACTION_FINGERPRINTS_READONLY_V1',
  observedAtUtc:'2026-12-07T00:00:00.000Z',taskCount:8,
  tasks:ACTIVE_TASK_NAMES.map(name=>({
   name,state:'Ready',enabled:true,triggerCount:1,repetitionIntervalsSeconds:[60],repetitionIntervalsStatus:'READ',
   actionCount:1,actionKind:'NODE',xmlSha256:sha,actionSha256:sha,
   sourceFingerprint:{state:'READ',pathClass:'PROJECT',extension:'.mjs',
    basename:'local-cycle.mjs',sha256:sha},
   lastRunUtc:'2026-12-06T15:00:00.000Z',nextRunUtc:'2026-12-06T15:01:00.000Z',
   lastTaskResult:0
  })),...overrides};
}

test('fingerprint projection accepts only exact fixed eight task names and strips raw fields',()=>{
 const input=raw();
 input.tasks[0].commandLine='SECRET_COMMAND';
 input.tasks[0].arguments='SECRET_ARGS';
 input.tasks[0].fullPath='E:/PRIVATE/SECRET';
 input.tasks[0].principal='SECRET_USER';
 const result=sanitizeActiveTaskActionFingerprints(input);
 assert.equal(result.taskCount,8);
 assert.equal(result.tasks[0].name,ACTIVE_TASK_NAMES[0]);
 const json=JSON.stringify(result);
 for(const secret of ['SECRET_COMMAND','SECRET_ARGS','E:/PRIVATE/SECRET','SECRET_USER'])
  assert.equal(json.includes(secret),false);
});

test('fingerprint projection rejects missing, reordered, duplicate and unallowlisted task sets',()=>{
 const missing=raw();missing.tasks.pop();missing.taskCount=7;
 assert.equal(sanitizeActiveTaskActionFingerprints(missing),null);
 const reordered=raw();[reordered.tasks[0],reordered.tasks[1]]=[reordered.tasks[1],reordered.tasks[0]];
 assert.equal(sanitizeActiveTaskActionFingerprints(reordered),null);
 const duplicate=raw();duplicate.tasks[1].name=duplicate.tasks[0].name;
 assert.equal(sanitizeActiveTaskActionFingerprints(duplicate),null);
 const injected=raw();injected.tasks[0].name='ZGMINI-UNAPPROVED-TASK';
 assert.equal(sanitizeActiveTaskActionFingerprints(injected),null);
});

test('fingerprint projection rejects malformed hashes, states and path metadata',()=>{
 const badHash=raw();badHash.tasks[0].actionSha256='not-a-sha';
 assert.equal(sanitizeActiveTaskActionFingerprints(badHash),null);
 const badState=raw();badState.tasks[0].sourceFingerprint.state='FOLLOW_AND_EXECUTE';
 assert.equal(sanitizeActiveTaskActionFingerprints(badState),null);
 const badPath=raw();badPath.tasks[0].sourceFingerprint.pathClass='CREDENTIALS';
 assert.equal(sanitizeActiveTaskActionFingerprints(badPath),null);
 const outside=raw();outside.tasks[0].sourceFingerprint.pathClass='OUTSIDE';
 outside.tasks[0].sourceFingerprint.state='OUTSIDE_ROOT';
 assert.equal(sanitizeActiveTaskActionFingerprints(outside).tasks[0].sourceFingerprint.sha256,null);
});

test('non-Windows invocation is explicitly unavailable and performs no side effect',async()=>{
 const result=await inspectActiveTaskActionFingerprintsReadonly({platform:'linux'});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'POWERSHELL_NOT_AVAILABLE');
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 assert.equal(result.taskChanges,0);
});

test('read-only inspector reports PASS only for eight exact single-action fingerprints',async()=>{
 const fixture=raw();
 let commandLineWasHidden=false;
 const run=await inspectActiveTaskActionFingerprintsReadonly({
  platform:'win32',systemRoot:'C:/Windows',
  spawnImpl:(exe,args,options)=>{
   assert.match(exe,/powershell\.exe$/i);
   assert.equal(options.shell,false);
   commandLineWasHidden=true;
   return {status:0,stdout:JSON.stringify(fixture),stderr:''};
  }
 });
 assert.equal(commandLineWasHidden,true);
 assert.equal(run.status,'PASS');
 assert.equal(run.taskCount,8);
 assert.equal(run.providerCalls,0);
 assert.equal(run.taskChanges,0);
 const partialFixture=raw();
 partialFixture.tasks[2].actionCount=2;
 const partial=await inspectActiveTaskActionFingerprintsReadonly({
  platform:'win32',systemRoot:'C:/Windows',
  spawnImpl:()=>({status:0,stdout:JSON.stringify(partialFixture),stderr:''})
 });
 assert.equal(partial.status,'PARTIAL');
 assert.equal(partial.code,'ACTIVE_TASK_ACTIONS_PARTIAL');
});

test('bounded launcher candidate strips outside-root hash and rejects invalid state',()=>{
 const input=raw();
 Object.assign(input.tasks[0].sourceFingerprint,{extension:'.vbs',nextEntryState:'OUTSIDE_ROOT',nextEntryPathClass:'OUTSIDE',nextEntrySha256:sha});
 assert.equal(sanitizeActiveTaskActionFingerprints(input).tasks[0].sourceFingerprint.nextEntrySha256,null);
 input.tasks[0].sourceFingerprint.nextEntryState='INVALID';
 assert.equal(sanitizeActiveTaskActionFingerprints(input),null);
});

test('unresolved wrapper remains partial',async()=>{const fixture=raw();fixture.tasks[0].sourceFingerprint.extension='.vbs';const result=await inspectActiveTaskActionFingerprintsReadonly({platform:'win32',systemRoot:'C:/Windows',spawnImpl:()=>({status:0,stdout:JSON.stringify(fixture)})});assert.equal(result.status,'PARTIAL');});
