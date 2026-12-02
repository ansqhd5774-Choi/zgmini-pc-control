import test from 'node:test';
import assert from 'node:assert/strict';
import {authenticate,validateSeat,SCHEMA,TITLE,REPOSITORY,toText,probeFixedVmPrograms,FIXED_VM_PATHS} from '../tools/pc-host-inventory-readonly.mjs';
function fixture(role='operating'){
 const body={schema:SCHEMA,operation:'host-inventory-readonly',
  requestId:'37f4c567-4f2a-4746-b811-2209af71bfb8',role};
 return {event:{action:'opened',repository:{full_name:REPOSITORY,private:true},
  issue:{number:2000,user:{login:'ansqhd5774-Choi'},title:TITLE,body:JSON.stringify(body)}},
  env:{GITHUB_REPOSITORY:REPOSITORY,GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_REF:'refs/heads/main',
  GITHUB_EVENT_NAME:'issues',GITHUB_RUN_ID:'43000000001',GITHUB_RUN_ATTEMPT:'1'}};
}
test('exact authenticated read-only request accepts each role',()=>{
 for(const role of ['operating','handoff']){
  const f=fixture(role);
  assert.equal(authenticate(f.event,f.env,role).role,role);
 }
});
test('C2505 historical deep evidence requires an explicit authenticated opt-in',()=>{
 const f=fixture();
 const body=JSON.parse(f.event.issue.body);
 body.c2505HistoricalRecoveryReadonly=true;
 f.event.issue.body=JSON.stringify(body);
 assert.equal(authenticate(f.event,f.env,'operating').c2505HistoricalRecoveryReadonly,true);
 for(const value of [false,'true',1,null]){
  const e=structuredClone(f.event),b=JSON.parse(e.issue.body);
  b.c2505HistoricalRecoveryReadonly=value;e.issue.body=JSON.stringify(b);
  assert.throws(()=>authenticate(e,f.env,'operating'));
 }
 const e=structuredClone(f.event),b=JSON.parse(e.issue.body);
 b.unrelated=true;e.issue.body=JSON.stringify(b);
 assert.throws(()=>authenticate(e,f.env,'operating'));
});
test('C2094 historical stage inspection requires exact authenticated opt-in',()=>{
 const f=fixture();
 const body=JSON.parse(f.event.issue.body);
 body.c2094HistoricalStageReadonly=true;
 f.event.issue.body=JSON.stringify(body);
 assert.equal(authenticate(f.event,f.env,'operating').c2094HistoricalStageReadonly,true);
 for(const value of [false,'true',1,null]){
  const e=structuredClone(f.event),b=JSON.parse(e.issue.body);
  b.c2094HistoricalStageReadonly=value;e.issue.body=JSON.stringify(b);
  assert.throws(()=>authenticate(e,f.env,'operating'));
 }
});
test('Public Owner Issue can use fixed read-only host inventory with exact IDs and Main ref',()=>{
 const f=fixture('operating');
 f.event.repository={full_name:REPOSITORY,private:false,id:1442936296,owner:{id:327938088}};
 f.event.sender={login:'ansqhd5774-Choi',id:327938088};
 f.event.issue.user={login:'ansqhd5774-Choi',id:327938088};
 assert.equal(authenticate(f.event,f.env,'operating').role,'operating');
 for(const mutate of [
  e=>e.sender.id=44,e=>e.issue.user.id=44,
  e=>e.repository.owner.id=44,e=>e.repository.id=44
 ]){
  const e=structuredClone(f.event);mutate(e);assert.throws(()=>authenticate(e,f.env,'operating'));
 }
 assert.throws(()=>authenticate(f.event,{...f.env,GITHUB_REF:'refs/heads/feature'},'operating'));
});
test('unauthenticated, extra command/path, wrong role, or duplicate input stops',()=>{
 const f=fixture();
 for(const mutate of [
  e=>e.action='labeled',
  e=>e.issue.user.login='other',e=>e.issue.title='run-shell',
  e=>{const b=JSON.parse(e.issue.body);b.cmd='dir';e.issue.body=JSON.stringify(b);},
  e=>{const b=JSON.parse(e.issue.body);b.role='handoff';e.issue.body=JSON.stringify(b);}
 ]){const e=structuredClone(f.event);mutate(e);assert.throws(()=>authenticate(e,f.env,'operating'));}
 assert.throws(()=>authenticate(f.event,{...f.env,GITHUB_ACTOR:'other'},'operating'));
});
test('strict host and runner identity, never conflate the two PCs',()=>{
 assert.equal(validateSeat('operating','OPERATING-01','zgmini-pc-03','OPERATING-01'),'MATCH');
 assert.equal(validateSeat('operating','DESKTOP-N62L0NG','zgmini-pc-03','DESKTOP-N62L0NG'),
  'OPERATING_HOST_COLLIDES_WITH_QUEUE');
 assert.equal(validateSeat('handoff','DESKTOP-N62L0NG','zgmini-handoff-ci-spare-01','DESKTOP-N62L0NG'),
  'MATCH');
 assert.equal(validateSeat('handoff','OTHER','zgmini-handoff-ci-spare-01','OTHER'),
  'HANDOFF_HOST_MISMATCH');
 assert.equal(validateSeat('operating','A','zgmini-pc-01','B'),'MATCH');
 assert.equal(validateSeat('operating','PC','zgmini-pc-05',''),'MATCH');
 assert.equal(validateSeat('handoff','DESKTOP-N62L0NG','zgmini-handoff-ci-spare-01',''),'MATCH');
 assert.equal(validateSeat('operating','','zgmini-pc-01',''),'HOST_IDENTITY_UNVERIFIED');
});
test('text report contains no paths, tokens, or raw memory dump',()=>{
 const text=toText({schema:'R',requestId:'id',runId:'1',attempt:'1',role:'handoff',
  host:'DESKTOP-N62L0NG',runnerName:'zgmini-handoff-ci-spare-01',
  expectedLabel:'zgmini-handoff-ci-isolated',status:'PASS',code:'READONLY_HOST_INVENTORY_COLLECTED',
  memory:{totalMiB:16000,freeMiB:1200}});
 assert.match(text,/memory.totalMiB=16000/);
 assert.doesNotMatch(text,/E:\\|TOKEN|PRIVATE|AppData/);
});

test('VM presence probe is pinned to six public C: standard paths only',()=>{
  assert.equal(FIXED_VM_PATHS.length,6);
  assert.equal(new Set(FIXED_VM_PATHS.map(x=>x[0])).size,6);
  for(const [id,filename] of FIXED_VM_PATHS){
    assert.match(id,/^[A-Z0-9_]+$/);
    assert.match(filename,/^C:\\/);
    assert.doesNotMatch(filename,/Users|AppData|\\.\\.|E:\\/);
  }
});
test('read-only VM inventory reports present, missing, symlink, IO unknown distinctly',()=>{
  const seen=[];
  const probe=probeFixedVmPrograms(filename=>{
    seen.push(filename);
    const index=seen.length-1;
    if(index===0)return {isSymbolicLink:()=>false,isFile:()=>true};
    if(index===1)return {isSymbolicLink:()=>true,isFile:()=>true};
    if(index===2)return {isSymbolicLink:()=>false,isFile:()=>false};
    const e=new Error('do not disclose native path');
    e.code=index===3?'ENOENT':index===4?'EPERM':'EIO';
    throw e;
  });
  assert.deepEqual(seen,FIXED_VM_PATHS.map(x=>x[1]));
  assert.deepEqual(probe.programs.map(x=>x.status),[
    'FILE_PRESENT','LINK_NOT_ATTESTED','NOT_A_FILE',
    'ABSENT_AT_FIXED_PATH','UNKNOWN_ACCESS_OR_IO','UNKNOWN_ACCESS_OR_IO'
  ]);
  assert.equal(probe.pathCount,6);
  assert.equal(probe.runtimeBoot,'NOT_EXECUTED');
  assert.equal(probe.virtualizationCpuFirmware,'NOT_CHECKED');
  assert.equal(probe.operationalWrites,0);
  assert.doesNotMatch(JSON.stringify(probe),/do not disclose|Program Files|AppData|C:\\\\/);
});
test('VM absence at fixed paths never claims there is no VM software anywhere',()=>{
  const inventory=probeFixedVmPrograms(()=>{const e=new Error('not found');e.code='ENOENT';throw e;});
  assert.equal(inventory.unlistedOrPortableInstalls,'NOT_CHECKED');
  assert.equal(inventory.verdict,'PRESENCE_ONLY_NOT_BOOT_OR_HARDWARE_PROOF');
  assert.ok(inventory.programs.every(x=>x.status==='ABSENT_AT_FIXED_PATH'));
});
