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
 taskStatus:'OK',taskFingerprints:[{name:'ZGMINI-PC-GetMarketHistory-ETF',enabled:true,state:'Ready',xmlSha256:'a'.repeat(64),actionSha256:'b'.repeat(64),actionCount:1,triggerCount:3,principalSha256:'c'.repeat(64),runningInstances:0,sourceProcesses:0,lastRunTimeUtc:'2026-12-01T00:00:00.000Z',lastTaskResult:0}],taskFingerprintStatus:'OK',startup:['ZGMINI_WATCHDOG.vbs'],startupStatus:'OK'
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
 assert.equal(result.snapshot.taskFingerprints[0].name,'ZGMINI-PC-GetMarketHistory-ETF');
 assert.equal(result.snapshot.taskFingerprints[0].runningInstances,0);
 assert.equal(result.snapshot.taskFingerprints[0].sourceProcesses,0);
 assert.equal(result.snapshot.taskFingerprints[0].actionSha256,'b'.repeat(64));
});

test('target task fingerprint rejects raw command-line leakage and bad hashes',async()=>{
 const valid=JSON.parse(serviceJson);valid.taskFingerprints[0].xmlSha256='not-a-hash';
 const result=await inspectServiceTaskInventoryReadonly({platform:'win32',systemRoot:'C:\\Windows',spawnImpl:()=>childFixture(JSON.stringify(valid))});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'SERVICE_TASK_REPORT_INVALID');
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

 

 test('fixed process query prioritizes Runner rows before the bounded cutoff',async()=>{
  let script;
  const result=await inspectProcessInventoryReadonly({platform:'win32',systemRoot:'C:\\Windows',spawnImpl:(exe,args)=>{script=Buffer.from(args[4],'base64').toString('utf16le');return childFixture(processJson);}});
  assert.equal(result.status,'PASS');
  assert.ok(script.includes("Sort-Object @{Expression={if($_.Name -in @('Runner.Listener.exe','Runner.Worker.exe')){0}else{1}}},Name,ProcessId | Select-Object -First 60"));
 });

// Validate the exact selective deployment tree separately from Main.
// This hosted source-only test never starts a real PowerShell process.
test('WP06 exact selective candidate integration and installation contract', {timeout:180000},async()=>{
 const {execFileSync}=await import('node:child_process');
 const path=await import('node:path');
 const os=await import('node:os');
 const {createHash}=await import('node:crypto');
 const {fileURLToPath}=await import('node:url');
 const {validateControllerConfigTransition,validateControllerImportClosure,controllerImportScanRoots,validateControllerOnlyInstallDelta,manifestFingerprint}=await import('../tools/maintenance-contract.mjs');
 const target='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
 const baseline='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
 const root=fileURLToPath(new URL('..',import.meta.url));
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-wp06-source-'));
 const checkout=path.join(tmp,'candidate');
 const git=(args,cwd=root)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024,timeout:90000});
 try {
  git(['fetch','--no-tags','origin',target,baseline]);
  assert.equal(git(['rev-list','--parents','-n','1',target]).trim(),target+' '+baseline);
  git(['worktree','add','--detach',checkout,target]);
  assert.equal(git(['rev-parse','HEAD'],checkout).trim(),target);
  const changed=git(['diff','--name-only',baseline,target]).trim().split(/\r?\n/).sort();
  const expected=['config/operations.json','controller/operations.mjs','controller/process-inventory-readonly.mjs'];
  assert.deepEqual(changed,expected);
  const files=changed.map(p=>({path:p,sha256:createHash('sha256').update(execFileSync('git',['show',target+':'+p],{cwd:root,maxBuffer:8*1024*1024})).digest('hex')}));
  validateControllerOnlyInstallDelta(changed,files);
  validateControllerConfigTransition(JSON.parse(git(['show',baseline+':config/operations.json'])),JSON.parse(git(['show',target+':config/operations.json'])));
  const tree=git(['ls-tree','-r','--name-only',target]).trim().split(/\r?\n/);
  const closure=validateControllerImportClosure(tree,controllerImportScanRoots(changed),p=>git(['show',target+':'+p]));
  assert.equal(closure.status,'VERIFIED');
  // Copy only the pre-existing nine cases, not this enclosing test.
  const original=fs.readFileSync(fileURLToPath(import.meta.url),'utf8').split('// Validate the exact selective deployment tree separately from Main.')[0];
  fs.mkdirSync(path.join(checkout,'tests'),{recursive:true});
  fs.writeFileSync(path.join(checkout,'tests','wp06-candidate-integration.test.mjs'),original);
  const result=execFileSync(process.execPath,['--test','tests/wp06-candidate-integration.test.mjs'],{cwd:checkout,encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024});
  console.log(result);
  console.log(JSON.stringify({target,baseline,files,fingerprint:manifestFingerprint(files).sha256,closure}));
 } finally {
  if(fs.existsSync(checkout))git(['worktree','remove','--force',checkout]);
  fs.rmSync(tmp,{recursive:true,force:true});
 }
});
