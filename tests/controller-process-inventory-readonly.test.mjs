import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import fs from 'node:fs';
import {runFixedPowerShell,inspectProcessInventoryReadonly,
 inspectServiceTaskInventoryReadonly} from '../controller/process-inventory-readonly.mjs';
import {runOperation} from '../controller/operations.mjs';

function childFixture(stdout,{code=0,signal=null}={}){
 const child=new EventEmitter();
 child.stdout=new EventEmitter();
 child.stderr=new EventEmitter();
 child.killed=false;
 child.kill=()=>{child.killed=true;return true;};
 queueMicrotask(()=>{
  child.stdout.emit('data',Buffer.from(stdout));
  child.emit('close',code,signal);
 });
 return child;
}
const processJson=JSON.stringify({
 schema:'ZGMINI_INDEPENDENT_PROCESS_INVENTORY_V1',
 observedAtUtc:'2026-12-01T00:00:00.000Z',totalProcessCount:12,selectedProcessCount:2,
 processCounts:[{name:'node.exe',count:2}],
 processes:[{name:'node.exe',pid:10,ppid:1,session:1,workingSetMiB:20,privateCommitMiB:30}]
});
const serviceJson=JSON.stringify({
 schema:'ZGMINI_INDEPENDENT_SERVICE_TASK_INVENTORY_V1',
 observedAtUtc:'2026-12-01T00:00:00.000Z',
 services:[{name:'ZGMINIController',state:'Running',startMode:'Auto'}],
 serviceStatus:'OK',tasks:[{name:'ZGMINI-Controller',state:'Ready'}],
 taskStatus:'OK',startup:['ZGMINI_WATCHDOG.vbs'],startupStatus:'OK'
});

test('fixed PowerShell runner uses encoded fixed script without shell',async()=>{
 let call;
 const result=await runFixedPowerShell('Write-Output fixed',{
  platform:'win32',systemRoot:'C:\\Windows',
  spawnImpl:(exe,args,options)=>{call={exe,args,options};return childFixture('{"ok":true}');}
 });
 assert.equal(result.status,'PASS');
 assert.equal(call.options.shell,false);
 assert.equal(call.options.windowsHide,true);
 assert.equal(call.exe,'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
 assert.deepEqual(call.args.slice(0,3),['-NoLogo','-NoProfile','-NonInteractive']);
 assert.equal(call.args[3],'-EncodedCommand');
 assert.equal(Buffer.from(call.args[4],'base64').toString('utf16le'),'Write-Output fixed');
});

test('process inventory is an independent read-only observation',async()=>{
 const result=await inspectProcessInventoryReadonly({
  platform:'win32',systemRoot:'C:\\Windows',
  spawnImpl:()=>childFixture(processJson)
 });
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'PROCESS_INVENTORY_COLLECTED');
 assert.equal(result.snapshot.totalProcessCount,12);
 assert.equal(result.snapshot.processes[0].name,'node.exe');
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
});

test('service/task inventory is a separate optional observation',async()=>{
 const result=await inspectServiceTaskInventoryReadonly({
  platform:'win32',systemRoot:'C:\\Windows',
  spawnImpl:()=>childFixture(serviceJson)
 });
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'SERVICE_TASK_INVENTORY_COLLECTED');
 assert.equal(result.snapshot.services[0].state,'Running');
 assert.equal(result.snapshot.tasks[0].state,'Ready');
});

test('unavailable service/task query does not alter process inventory result',async()=>{
 const processResult=await inspectProcessInventoryReadonly({
  platform:'win32',systemRoot:'C:\\Windows',
  spawnImpl:()=>childFixture(processJson)
 });
 const serviceResult=await inspectServiceTaskInventoryReadonly({
  platform:'win32',systemRoot:'C:\\Windows',
  spawnImpl:()=>{const c=new EventEmitter();c.stdout=new EventEmitter();c.stderr=new EventEmitter();
   queueMicrotask(()=>c.emit('close',1,null));c.kill=()=>true;return c;}
 });
 assert.equal(processResult.status,'PASS');
 assert.equal(serviceResult.status,'STATE_UNKNOWN');
 assert.equal(serviceResult.code,'POWERSHELL_QUERY_FAILED');
});

test('process inventory rejects unregistered names and malformed counters',async()=>{
 const invalid=JSON.stringify({schema:'ZGMINI_INDEPENDENT_PROCESS_INVENTORY_V1',
  observedAtUtc:'2026-12-01T00:00:00.000Z',totalProcessCount:1,selectedProcessCount:1,
  processCounts:[{name:'secret-app.exe',count:1}],processes:[]});
 const result=await inspectProcessInventoryReadonly({
  platform:'win32',systemRoot:'C:\\Windows',spawnImpl:()=>childFixture(invalid)
 });
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'PROCESS_REPORT_INVALID');
});

test('non-Windows execution does not start PowerShell',async()=>{
 let called=false;
 const result=await runFixedPowerShell('fixed',{platform:'linux',systemRoot:'/windows',
  spawnImpl:()=>{called=true;throw Error('must not run');}});
 assert.equal(result.code,'POWERSHELL_NOT_AVAILABLE');
 assert.equal(called,false);
});

test('operation registry exposes both probes as light A operations',()=>{
 const config=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(config.operations['process-inventory-readonly'],
  {grade:'A',timeoutSeconds:60,resource:'light'});
 assert.deepEqual(config.operations['process-service-task-inventory-readonly'],
  {grade:'A',timeoutSeconds:60,resource:'light'});
 assert.equal(config.mutationsEnabled,false);
});


test('independent Controller A dispatcher routes process and service probes separately',async()=>{
 const processResult=await runOperation({operation:'process-inventory-readonly'},{
  processInventoryOptions:{platform:'win32',systemRoot:'C:\\Windows',
   spawnImpl:()=>childFixture(processJson)}
 });
 const serviceResult=await runOperation({operation:'process-service-task-inventory-readonly'},{
  processInventoryOptions:{platform:'win32',systemRoot:'C:\\Windows',
   spawnImpl:()=>childFixture(serviceJson)}
 });
 assert.equal(processResult.code,'PROCESS_INVENTORY_COLLECTED');
 assert.equal(serviceResult.code,'SERVICE_TASK_INVENTORY_COLLECTED');
});


test('repeated overflow events stop and clean up only once',async()=>{
 let kills=0,destroys=0;
 const result=await runFixedPowerShell('fixed',{
  platform:'win32',systemRoot:'C:\\Windows',maxOutputBytes:1024,
  spawnImpl:()=>{
   const child=new EventEmitter();
   child.stdout=new EventEmitter();
   child.stdout.destroy=()=>{destroys++;};
   child.kill=()=>{kills++;return false;};
   queueMicrotask(()=>{
    child.stdout.emit('data',Buffer.alloc(1025));
    child.stdout.emit('data',Buffer.alloc(1025));
    child.emit('close',1,null);
   });
   return child;
  }
 });
 assert.deepEqual(result,{status:'STATE_UNKNOWN',code:'POWERSHELL_OUTPUT_LIMIT'});
 assert.equal(kills,1);
 assert.equal(destroys,1);
});
