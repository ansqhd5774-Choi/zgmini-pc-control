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

 
// Prepare the already published exact WP06 specification; no submission or PC effect.
test('WP06 published manifest prepares a valid independent maintenance envelope',{timeout:120000},async()=>{
 const {execFileSync}=await import('node:child_process');
 const path=await import('node:path');
 const os=await import('node:os');
 const {fileURLToPath,pathToFileURL}=await import('node:url');
 const {createHash}=await import('node:crypto');
 const target='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
 const installedSha='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
 const maintenance='ea292662a3d39e9b94e1340b525c5466c8729c72';
 const published='7d7f3025be564088fae295128822cdf3f5dd9700';
 const root=fileURLToPath(new URL('..',import.meta.url));
 const git=(args)=>execFileSync('git',args,{cwd:root,maxBuffer:8*1024*1024,timeout:60000});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-wp06-contract-'));
 try{
  git(['fetch','--no-tags','origin',published,maintenance]);
  const bytes=git(['show',published+':approvals/controller-updates/'+target+'.json']);
  const pin=JSON.parse(git(['show',published+':approvals/controller-selective-targets/'+target+'.json']));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\\0'.replace('\\0','\0')).update(bytes).digest('hex'),'1f306a5177f36ac930246295bd9703db10ecc5e4');
  for(const name of ['maintenance-contract.mjs','source-bundle-register.mjs'])
   fs.writeFileSync(path.join(tmp,name),git(['show',maintenance+':tools/'+name]));
  const old=await import(pathToFileURL(path.join(tmp,'maintenance-contract.mjs')).href);
  const request=old.prepareControllerUpdateRequest(bytes,{installedSha,chatId:'chat-wp06-5241'});
  const checked=old.validateUpdateRequest(request,bytes,{actor:'ansqhd5774-Choi',installedSha});
  old.validateControllerSelectivePin(checked.manifest,pin);
  const current=await import('../tools/maintenance-contract.mjs');
  const currentChecked=current.validateUpdateRequest(request,bytes,{actor:'ansqhd5774-Choi',installedSha});
  current.validateControllerSelectivePin(currentChecked.manifest,pin);
  console.log('WP06_PREPARED_ENVELOPE '+JSON.stringify({repository_full_name:'ansqhd5774-Choi/zgmini-pc-control',title:'pc-controller-update',labels:['pc-maintenance','pc-independent'],body:JSON.stringify(request)}));
  assert.equal(request.approvalManifestSha256,createHash('sha256').update(bytes).digest('hex'));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
