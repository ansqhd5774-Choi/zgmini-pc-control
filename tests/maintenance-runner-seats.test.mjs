import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dedicatedPcRunnerRows,requireCompleteRunnerInventory} from '../tools/update.mjs';

const seats=()=>Array.from({length:6},(_,i)=>({
 name:`zgmini-pc-0${i+1}`,status:'online',busy:false,
}));

test('six dedicated seats are verified by unique name with independent spare present',()=>{
 const original=seats();
 const withSpare=[{name:'zgmini-handoff-ci-spare-01',status:'online',busy:false},...original];
 assert.deepEqual(dedicatedPcRunnerRows(original),original);
 assert.deepEqual(dedicatedPcRunnerRows(withSpare,{requireOnline:true,requireIdle:true}),original);
});

test('independent spare busy or offline does not block dedicated maintenance drain',()=>{
 const original=seats();
 const withSpare=[...original,{name:'zgmini-handoff-ci-spare-01',status:'offline',busy:true}];
 assert.deepEqual(dedicatedPcRunnerRows(withSpare,{requireOnline:true,requireIdle:true}),original);
});

test('missing or duplicate dedicated seat is never accepted',()=>{
 assert.equal(dedicatedPcRunnerRows(null),null);
 assert.equal(dedicatedPcRunnerRows([]),null);
 assert.equal(dedicatedPcRunnerRows(seats().slice(0,5)),null);
 assert.equal(dedicatedPcRunnerRows([...seats(),seats()[0]]),null);
 assert.equal(dedicatedPcRunnerRows([{name:'other'}]),null);
});

test('required online and idle flags only apply to the six dedicated seats',()=>{
 const offline=seats();
 offline[1].status='offline';
 assert.equal(dedicatedPcRunnerRows(offline,{requireOnline:true}),null);
 assert.equal(dedicatedPcRunnerRows(offline,{requireIdle:true})?.length,6);
 const busy=seats();
 busy[4].busy=true;
 assert.equal(dedicatedPcRunnerRows(busy,{requireIdle:true}),null);
 assert.equal(dedicatedPcRunnerRows(busy,{requireOnline:true})?.length,6);
});

test('complete repository Runner inventory selects only operating six',()=>{
 const original=seats();
 const withSpare=[{name:'zgmini-handoff-ci-spare-01',status:'offline',busy:true},...original];
 assert.deepEqual(requireCompleteRunnerInventory({total_count:7,runners:withSpare}),original);
});

test('partial Github API pages and missing total_count fail closed',()=>{
 for(const response of [null,{runners:seats()},
   {total_count:101,runners:seats()},
   {total_count:5,runners:seats()},
   {total_count:'6',runners:seats()}]){
  assert.throws(()=>requireCompleteRunnerInventory(response),
    {code:'RUNNER_INVENTORY_INCOMPLETE'});
 }
});

test('complete inventory still rejects duplicated or missing operating seats',()=>{
 for(const runners of [seats().slice(1),[...seats(),seats()[0]]]){
  assert.throws(()=>requireCompleteRunnerInventory({total_count:runners.length,runners}),
    {code:'RUNNER_SET_DRIFT'});
 }
});

test('unknown busy states in operating seats never pass an install precheck',()=>{
 for(const busy of [undefined,null,0,'false']){
  const rows=seats(); rows[0].busy=busy;
  assert.throws(()=>requireCompleteRunnerInventory({total_count:6,runners:rows}),
    {code:'RUNNER_STATE_INVALID'});
 }
});

// Guard the mutation ordering: a read failure must occur before a rollback
// disables intake. This source contract complements the inventory unit tests.
test('independent rollback preflights inventory before pausing intake',()=>{
 const source=readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
 const start=source.indexOf('  restore:async()=>{');
 const end=source.indexOf('  verifyRestoredPrevious:async',start);
 assert.ok(start>=0&&end>start,'restore port must exist');
 const restore=source.slice(start,end);
 const read=restore.indexOf('if(recoveryOperator&&!pausedByUs)apiRunners();');
 const pause=restore.indexOf('openRollbackPause(');
 const disable=restore.indexOf("github('actions/workflows/pc-job.yml/disable','PUT')");
 assert.ok(read>=0&&pause>read&&disable>read,
  'independent recovery inventory preflight must precede intake mutation');
 assert.match(restore,/for\(let n=0;n<180;n\+\+\)\{\s*const rows=apiRunners\(\)/,
  'actual drain must still recheck fresh inventory');
});

test('global six-seat drain is required while one Supervisor owns and terminates all six listener trees',()=>{
 const supervisor=readFileSync(new URL('../controller/supervisor.mjs',import.meta.url),'utf8');
 const updater=readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');

 // One Supervisor launches seats 1..6 and its shutdown path terminates each
 // child tree. A busy child is therefore not an unrelated spare Runner.
 assert.ok(supervisor.includes('for(let seat=1;seat<=6;seat++)launch(seat)'));
 assert.ok(supervisor.includes('function terminateChildTree(pid)'));
 assert.ok(supervisor.includes("spawnSync('taskkill.exe',['/PID',String(pid),'/T','/F']"));
 assert.ok(supervisor.includes('for(const c of live)terminateChildTree(c?.pid)'));

 // The updater requires all six named seats online and idle, no blocking
 // leases, and no in-progress/queued/waiting PC Jobs before stopping the
 // shared Supervisor tree. Keep this invariant until per-seat isolation exists.
 const drainStart=updater.indexOf('  waitForDrain:async()=>{');
 const backupStart=updater.indexOf('  backup:async()=>{',drainStart);
 assert.ok(drainStart>=0&&backupStart>drainStart);
 const drain=updater.slice(drainStart,backupStart);
 assert.ok(drain.includes('const rows=apiRunners(),seats=dedicatedPcRunnerRows(rows);'));
 assert.ok(drain.includes("seats.every(x=>x.status==='online')"));
 assert.ok(drain.includes('const busy=seats.some(x=>x.busy)'));
 assert.ok(drain.includes('if(!busy&&!leases.length&&!pending)'));
 assert.ok(drain.includes('quiet>=2'));

 const stopStart=updater.indexOf('  stopOwnSupervisor:async()=>{');
 const switchStart=updater.indexOf('  switchVersion:async()=>{',stopStart);
 assert.ok(stopStart>=0&&switchStart>stopStart);
 const stop=updater.slice(stopStart,switchStart);
 assert.ok(stop.includes('waitForSupervisorStopIdle('));
 assert.ok(stop.includes("execFileSync('taskkill.exe',['/PID',String(oldOwner.owner.pid),'/T','/F']"));
});



test('per-seat request leases do not imply per-seat Controller source or Supervisor isolation',()=>{
 const entry=readFileSync(new URL('../controller/entry.mjs',import.meta.url),'utf8');
 const engine=readFileSync(new URL('../controller/engine.mjs',import.meta.url),'utf8');
 const common=readFileSync(new URL('../controller/common.mjs',import.meta.url),'utf8');
 const supervisor=readFileSync(new URL('../controller/supervisor.mjs',import.meta.url),'utf8');
 const installer=readFileSync(new URL('../tools/install.mjs',import.meta.url),'utf8');
 const updater=readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
 const watchdog=readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');

 // Seat identity and per-seat work leases are real, but only serialize work
 // inside the same shared Controller root.
 assert.ok(entry.includes("const controller=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(controller);"));
 assert.ok(entry.includes("process.env.RUNNER_NAME?.match(/^zgmini-pc-0([1-6])$/)?.[1]"));
 assert.ok(engine.includes("releaseSeat=exclusive(path.join(root,'leases'),'seat-'+seat)"));
 assert.ok(engine.includes("releaseRequest=exclusive(path.join(root,'leases'),'request-'+request.requestId)"));
 assert.ok(common.includes("const p=path.join(root,id);"));

 // The six listeners still inherit the same control root and Supervisor nonce;
 // one host manifest pins one controller tree and one common data root.
 assert.ok(supervisor.includes("const ownLease=path.join(root,'leases/supervisor'),ownerFile=path.join(ownLease,'owner.json');"));
 assert.ok(supervisor.includes("ZGMINI_CONTROL_ROOT:root,ZGMINI_SUPERVISOR_NONCE:leaseNonce"));
 assert.ok(installer.includes("const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:controlSha,dataRoot:'E:/ZGmini/data'"));
 assert.ok(installer.includes("fs.writeFileSync(path.join(root,'host.json'),JSON.stringify(host,null,2))"));

 // Update still switches shared controller/config directories and host.json;
 // Watchdog validates that same shared controller source rather than a seat pin.
 assert.ok(updater.includes("for(const rel of ['controller','config'])"));
 assert.ok(updater.includes("fs.renameSync(path.join(stageRoot,'host.json'),hostPath)"));
 assert.ok(watchdog.includes("const control='E:/ZGmini/automation/pc-control';"));
 assert.ok(watchdog.includes("for(const [rel,hash] of Object.entries(host.controllerFiles))"));
});
