import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectPcSource,inspectFixedCreditR2Source,taskAction} from '../controller/pc-source-readonly.mjs';
import {createHash} from 'node:crypto';
import {projectSourcePreflightReport} from '../controller/report-upload-verified.mjs';

const fixture=t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-pc-source-fixture-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const put=(name,body)=>{const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body);return p;};
 const dataRoot=path.join(root,'data');fs.mkdirSync(dataRoot);
 put('start.cmd','node projects/pilot/scripts/pc-writer/local-cycle.mjs');
 put('projects/pilot/.git','gitdir: fake');
 put('projects/pilot/scripts/pc-writer/local-cycle.mjs','export {}');
 put('projects/pilot/scripts/pc-writer/run-local.mjs','export {}');
 put('projects/pilot/lib/market-breadth/us-provisional-r1.mjs','export {}');
 const task='<Task><Actions><Exec><Command>start.cmd</Command><Arguments>--publish</Arguments></Exec></Actions></Task>';
 return {root,dataRoot,put,task};
};

test('read-only Core task trace resolves Git HEAD, dirty names and required file hashes',t=>{
 const f=fixture(t),read=[];const git=(cwd,args)=>{
  assert.equal(cwd.toLowerCase(),fs.realpathSync.native(path.join(f.root,'projects/pilot')).toLowerCase());
  assert.ok([['rev-parse','HEAD'],['status','--porcelain','--untracked-files=no']].some(x=>JSON.stringify(x)===JSON.stringify(args)));
  return args[0]==='rev-parse'?'a'.repeat(40)+'\n':' M scripts/pc-writer/run-local.mjs\n';
 };
 const before=fs.readFileSync(path.join(f.root,'start.cmd'));
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,git,
  read:p=>{read.push(p);return fs.readFileSync(p);}});
 assert.equal(result.status,'PASS');assert.equal(result.sourceResolved,true);
 assert.equal(result.runtimeSourceVerified,false);
 assert.equal(result.evidenceLevel,'STATIC_LAUNCHER_TRACE_ONLY');
 assert.equal(result.sourceHead,'a'.repeat(40),JSON.stringify({code:result.code,sourceResolved:result.sourceResolved,sourceRoot:result.sourceRoot}));
 assert.deepEqual(result.trackedDirty,['scripts/pc-writer/run-local.mjs']);
 assert.equal(result.sourceRoot,'projects/pilot');
 assert.equal(result.tracedLaunchers.length,2);
 assert.equal(result.requiredFiles.find(x=>x.path.endsWith('us-breadth-provisional-cycle.mjs')).exists,false);
 assert.deepEqual(fs.readFileSync(path.join(f.root,'start.cmd')),before);
 const canonicalRoot=fs.realpathSync.native(f.root).toLowerCase()+path.sep;
 assert.ok(read.every(p=>p.toLowerCase().startsWith(canonicalRoot)));
});

test('outside-root script references and unknown launchers do not access arbitrary files',t=>{
 const f=fixture(t);
 const external=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-outside-'));
 t.after(()=>fs.rmSync(external,{recursive:true,force:true}));
 fs.writeFileSync(path.join(external,'secret.mjs'),'not-for-reading');
 f.put('start.cmd',`node ../${path.basename(external)}/secret.mjs`);
 const paths=[];
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  read:p=>{paths.push(p);return fs.readFileSync(p);},git:()=>{throw Error('should not call git');}});
 assert.equal(result.sourceResolved,false);
 assert.equal(result.sourceHead,null);
 assert.equal(paths.includes(path.join(external,'secret.mjs')),false);
 assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);
});

test('task XML returns only fixed action fields; decoded arguments are not executed',()=>{
 const action=taskAction('<Task><Command>wscript.exe</Command><Arguments>&quot;run.vbs&quot; &amp; whoami</Arguments></Task>');
 assert.deepEqual(action,{command:'wscript.exe',arguments:'"run.vbs" & whoami',workingDirectory:''});
});

test('Windows UTF-16LE Task XML buffers retain the real launcher path',()=>{
 const xml='<Task><Actions><Exec><Command>E:\\ZGmini\\automation\\core.vbs</Command><Arguments>&quot;E:\\ZGmini\\projects\\core.cmd&quot;</Arguments></Exec></Actions></Task>';
 const expected=taskAction(xml);
 assert.deepEqual(taskAction(Buffer.from(xml,'utf16le')),expected);
 assert.deepEqual(taskAction(Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from(xml,'utf16le')])),expected);
 assert.deepEqual(taskAction(Buffer.from(xml,'utf8')),expected);
});

test('Core Task Arguments with script paths are summarized without treating array index as a suffix',t=>{
 const f=fixture(t);
 const xml='<Task><Actions><Exec><Command>start.cmd</Command><Arguments>&quot;launch.vbs&quot; --publish</Arguments></Exec></Actions></Task>';
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:xml,git:()=>''});
 assert.equal(result.status,'PASS');
 assert.deepEqual(result.coreTaskAction.scriptFiles,['launch.vbs']);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
});

test('bounded Writer checkpoint extracts runtime-reported Git SHA without leaking unrelated metadata',t=>{
 const f=fixture(t),head='b'.repeat(40);
 f.put('data/pc-writer/local-writer-last-run.json',
  JSON.stringify({source:head,at:'2026-11-03T04:00:00Z',status:'VERIFIED',
   credentials:'SECRET_NEVER_DISCLOSED',providerRows:['PRIVATE']}));
 f.put('start.cmd','rem no project reference');
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:()=>{throw Error('No checkout was resolved');}});
 assert.equal(result.sourceResolved,false);
 assert.equal(result.runtimeSourceVerified,false);
 assert.deepEqual(result.lastWriterEvidence,{
  evidenceLevel:'STORED_WRITER_RUNTIME_CHECKPOINT',
  sourceHead:head,at:'2026-11-03T04:00:00Z',status:'VERIFIED',
 });
 assert.doesNotMatch(JSON.stringify(result),/SECRET_NEVER_DISCLOSED|PRIVATE/);
});

test('malformed Writer checkpoint does not become invented runtime evidence',t=>{
 const f=fixture(t);
 f.put('start.cmd','rem no project reference');
 f.put('data/pc-writer/local-writer-last-run.json','not-json');
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task});
 assert.equal(result.sourceResolved,false);
 assert.equal(result.lastWriterEvidence,undefined);
});

test('fixed historical checkout reports HEAD and Writer agreement as candidate only',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release';
 const sha='c'.repeat(40);
 f.put('start.cmd','rem Core wrapper has no direct checkout reference');
 const mark=path.join(f.root,p,'.git');
 fs.mkdirSync(mark,{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/scripts/pc-writer/run-local.mjs','export {}');
 f.put(p+'/scripts/pc-writer/inflation-causal-public-auto-publication-r1.mjs','export const inflation=1');
 f.put(p+'/scripts/pc-writer/inflation-causal-public-auto-publication-r1.test.mjs','export const inflationTest=1');
 f.put('data/pc-writer/config.json',JSON.stringify({source:{sha}}));
 f.put('data/pc-writer/local-writer-last-run.json',
  JSON.stringify({source:sha,at:'2026-11-03T08:00:00Z',status:'VERIFIED',
   secret:'UNSAFE_SECRET_VALUE'}));
 const seen=[];
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:(cwd,args)=>{
   seen.push(args);
   assert.equal(cwd.toLowerCase(),fs.realpathSync.native(path.join(f.root,p)).toLowerCase());
   return args[0]==='rev-parse'?sha+'\n':'';
  }});
 assert.equal(result.status,'PASS');
 assert.equal(result.sourceResolved,false);
 assert.equal(result.runtimeSourceVerified,false);
 assert.equal(result.sourceHead,null);
 assert.equal(result.historicalCheckoutCandidate.evidenceLevel,
  'HISTORICAL_CHECKOUT_NOT_CORE_RUNTIME');
 assert.equal(result.historicalCheckoutCandidate.sourceRoot,p);
 assert.equal(result.historicalCheckoutCandidate.head,sha,JSON.stringify({code:result.code,historical:result.historicalCheckoutCandidate}));
 assert.equal(result.historicalCheckoutCandidate.gitVerified,true);
 assert.equal(result.historicalCheckoutCandidate.trackedDirty,false);
 assert.equal(result.historicalCheckoutCandidate.matchesWriterCheckpoint,true);
 const inventory=result.historicalCheckoutCandidate.writerSourceInventory;
 assert.equal(inventory.complete,true);
 for(const name of ['run-local.mjs','inflation-causal-public-auto-publication-r1.mjs',
  'inflation-causal-public-auto-publication-r1.test.mjs']){
  const file=inventory.files.find(x=>x.path==='scripts/pc-writer/'+name);
  assert.match(file?.sha256??'',/^[a-f0-9]{64}$/);
  assert.equal(file.trackedDirty,null,'historical Git status excludes untracked files');
 }
 assert.equal(result.historicalCheckoutCandidate.requiredFiles
  .find(x=>x.path==='scripts/pc-writer/us-breadth-provisional-cycle.mjs').exists,false);
 assert.equal(seen.length,2);
 assert.doesNotMatch(JSON.stringify(result),/UNSAFE_SECRET_VALUE/);
 assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);
});

test('historical candidate without config agreement has no expanded Writer inventory',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release';
 f.put('start.cmd','rem no source reference');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put('data/pc-writer/config.json',JSON.stringify({source:'b'.repeat(40)}));
 f.put('data/pc-writer/local-writer-last-run.json',JSON.stringify({source:'a'.repeat(40)}));
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:(cwd,args)=>args[0]==='rev-parse'?'a'.repeat(40):''});
 assert.equal(result.historicalCheckoutCandidate.gitVerified,true);
 assert.equal(result.historicalCheckoutCandidate.writerSourceInventory,undefined);
 assert.equal(result.runtimeSourceVerified,false);
});

test('dirty historical candidate hashes are not mistaken for clean per-file state',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release',sha='c'.repeat(40);
 f.put('start.cmd','rem no source reference');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/scripts/pc-writer/run-local.mjs','export {}');
 f.put('data/pc-writer/config.json',JSON.stringify({source:sha}));
 f.put('data/pc-writer/local-writer-last-run.json',JSON.stringify({source:sha}));
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:(cwd,args)=>args[0]==='rev-parse'?sha:' M scripts/pc-writer/run-local.mjs\n'});
 const candidate=result.historicalCheckoutCandidate;
 assert.equal(candidate.trackedDirty,true);
 assert.equal(candidate.writerSourceInventory.files.find(x=>x.path==='scripts/pc-writer/run-local.mjs').trackedDirty,null);
 assert.equal(result.sourceResolved,false);
 assert.equal(result.runtimeSourceVerified,false);
});

test('untracked historical Writer JS never receives a false clean assertion',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release',sha='d'.repeat(40);
 f.put('start.cmd','rem no source reference');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/scripts/pc-writer/new-untracked.mjs','export const newFile=1');
 f.put('data/pc-writer/config.json',JSON.stringify({source:sha}));
 f.put('data/pc-writer/local-writer-last-run.json',JSON.stringify({source:sha}));
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  // Simulate Git --untracked-files=no returning an empty status for new file.
  git:(cwd,args)=>args[0]==='rev-parse'?sha:''});
 const candidate=result.historicalCheckoutCandidate;
 assert.equal(candidate.trackedDirty,false);
 const file=candidate.writerSourceInventory.files.find(x=>x.path==='scripts/pc-writer/new-untracked.mjs');
 assert.match(file.sha256,/^[a-f0-9]{64}$/);
 assert.equal(file.trackedDirty,null);
});

test('escaped Git pointer cannot be used to read a historical checkout',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release';
 f.put('start.cmd','rem no active repo reference');
 const external=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-pc-source-outside-'));
 t.after(()=>fs.rmSync(external,{recursive:true,force:true}));
 f.put(p+'/.git','gitdir: '+external);
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:()=>{throw Error('GIT_MUST_NOT_RUN')}});
 assert.equal(result.status,'PASS');
 assert.equal(result.sourceResolved,false);
 assert.equal(result.historicalCheckoutCandidate,undefined);
 assert.equal(result.runtimeSourceVerified,false);
});


test('fixed Credit R2 module SHA survives bounded pc-source-preflight summary without raw data',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release',sha='c'.repeat(40);
 f.put('start.cmd','rem Core wrapper has no direct checkout reference');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/scripts/pc-writer/run-local.mjs','export {}');
 const code='export const creditR2=0; // zero must remain valid';
 const src=f.put(p+'/lib/market-score/credit-r2.mjs',code);
 f.put('data/pc-writer/config.json',JSON.stringify({source:{sha}}));
 f.put('data/pc-writer/local-writer-last-run.json',
  JSON.stringify({source:sha,at:'2026-11-18T10:45:39Z',status:'VERIFIED'}));
 const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:(cwd,args)=>args[0]==='rev-parse'?sha:''});
 assert.equal(result.runtimeSourceVerified,false);
 const module=result.historicalCheckoutCandidate.creditR2Module;
 assert.equal(module.status,'PASS');
 assert.equal(module.sha256,createHash('sha256').update(code).digest('hex'));
 assert.equal(module.evidenceLevel,'CHECKOUT_FILE_NOT_CORE_RUNTIME');
 assert.equal(module.gitTrackedProven,null);
 const projected=projectSourcePreflightReport({operation:'pc-source-preflight',result});
 assert.equal(projected.result.historicalCheckoutCandidate.creditR2Module.sha256,module.sha256);
 assert.equal(projected.result.historicalCheckoutCandidate.moduleSourceInventory.filesTransfer,'OMITTED_SUMMARY_ONLY');
 assert.equal(fs.readFileSync(src,'utf8'),code);
});

test('fixed nested source refuses symlinks, missing file, outside path and never leaks bytes',t=>{
 const f=fixture(t),source=path.join(f.root,'projects','pilot');
 const outside=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-credit-probe-outside-'));
 t.after(()=>fs.rmSync(outside,{recursive:true,force:true}));
 const secret=path.join(outside,'secret.mjs');fs.writeFileSync(secret,'PROTECTED_PRIVATE_BYTES');
 assert.equal(inspectFixedCreditR2Source(source).status,'STATE_UNKNOWN');
 const file=path.join(source,'lib','market-score','credit-r2.mjs');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 let linked=false;
 try{fs.symlinkSync(secret,file,'file');linked=true;}
 catch(error){if(!['EPERM','EACCES','ENOTSUP'].includes(error?.code))throw error;}
 if(linked){
  const r=inspectFixedCreditR2Source(source);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.sha256,null);
  assert.doesNotMatch(JSON.stringify(r),/PROTECTED_PRIVATE_BYTES|secret\.mjs/);
 }
 assert.equal(inspectFixedCreditR2Source(outside).status,'STATE_UNKNOWN');
});

test('historical checkout without approved config match cannot expose Credit R2 digest',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release';
 f.put('start.cmd','rem no project');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/lib/market-score/credit-r2.mjs','export const noProof=1');
 f.put('data/pc-writer/config.json',JSON.stringify({source:'a'.repeat(40)}));
 f.put('data/pc-writer/local-writer-last-run.json',JSON.stringify({source:'b'.repeat(40)}));
 const r=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,
  git:(cwd,args)=>args[0]==='rev-parse'?'b'.repeat(40):''});
 assert.equal(r.historicalCheckoutCandidate.creditR2Module,undefined);
});

for(const extension of ['ps1','js']){
 test(`read-only Core Task trace follows a fixed ${extension} launcher into the approved checkout`,t=>{
  const f=fixture(t);
  f.put('start.cmd',extension==='ps1'
   ? 'powershell.exe -NoProfile -File launch.ps1'
   : 'wscript.exe launch.js');
  f.put('launch.'+extension,
   'var next = "node projects/pilot/scripts/pc-writer/local-cycle.mjs";');
  const seen=[];
  const result=inspectPcSource({dataRoot:f.dataRoot,
   coreTaskXml:`<Task><Actions><Exec><Command>${extension==='ps1'?'powershell.exe':'wscript.exe'}</Command><Arguments>${extension==='ps1'?'-NoProfile -File launch.ps1':'launch.js'}</Arguments></Exec></Actions></Task>`,
   git:(cwd,args)=>{
    seen.push(args);
    assert.equal(cwd.toLowerCase(),fs.realpathSync.native(path.join(f.root,'projects/pilot')).toLowerCase());
    return args[0]==='rev-parse'?'a'.repeat(40):'';
   }});
  assert.equal(result.sourceResolved,true,JSON.stringify({extension,code:result.code,launchers:result.tracedLaunchers}));
  assert.equal(result.sourceRoot,'projects/pilot');
  assert.equal(result.sourceHead,'a'.repeat(40));
  assert.equal(result.tracedLaunchers.some(x=>x.path==='launch.'+extension),true);
  assert.equal(seen.length,2);
  assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);assert.equal(result.sqliteOpened,false);
  assert.equal(fs.readFileSync(path.join(f.root,'launch.'+extension),'utf8'),
   'var next = "node projects/pilot/scripts/pc-writer/local-cycle.mjs";');
 });
}

for(const historical of [false,true])test('scoped trace skips unused inventory but preserves '+(historical?'historical':'direct')+' identity and Git evidence',t=>{
 const f=fixture(t),p='projects/zgmini-earnings-history-pc-release',sha='c'.repeat(40);
 f.put('start.cmd',historical?'rem no direct source':'node '+p+'/scripts/pc-writer/local-cycle.mjs');
 fs.mkdirSync(path.join(f.root,p,'.git'),{recursive:true});
 f.put(p+'/scripts/pc-writer/local-cycle.mjs','export {}');
 f.put(p+'/scripts/pc-writer/run-local.mjs','export {}');
 const unrelated=f.put(p+'/scripts/pc-writer/unrelated.mjs','export const unrelated=1');
 f.put(p+'/lib/market-score/credit-r2.mjs','export const credit=1');
 for(let i=0;i<20;i++)f.put(p+'/lib/market-score/unrelated-'+i+'.mjs','export const x='+i);
 f.put('data/pc-writer/config.json',JSON.stringify({source:sha}));
 f.put('data/pc-writer/local-writer-last-run.json',JSON.stringify({source:sha,status:'VERIFIED'}));
 const observe=includeInventory=>{
  const reads=[],calls=[];
  const result=inspectPcSource({dataRoot:f.dataRoot,coreTaskXml:f.task,includeInventory,
   read:file=>{reads.push(path.resolve(file).toLowerCase());return fs.readFileSync(file);},
   git:(_cwd,args)=>{calls.push(args);return args[0]==='rev-parse'?sha:' M scripts/pc-writer/run-local.mjs\n';}});
  return {result,reads,calls};
 };
 const full=observe(undefined),scoped=observe(false);
 const strip=({writerSourceInventory,moduleSourceInventory,creditR2Module,requiredFiles,historicalCheckoutCandidate,...identity})=>({
  ...identity,...(historicalCheckoutCandidate?{historicalCheckoutCandidate:strip(historicalCheckoutCandidate)}:{})});
 assert.deepEqual(strip(scoped.result),strip(full.result));
 assert.deepEqual(scoped.calls,full.calls);
 assert.equal(scoped.result.sourceResolved,!historical);
 const fullCandidate=historical?full.result.historicalCheckoutCandidate:full.result;
 const scopedCandidate=historical?scoped.result.historicalCheckoutCandidate:scoped.result;
 assert.ok(fullCandidate.writerSourceInventory);
 assert.ok(fullCandidate.moduleSourceInventory);
 assert.equal(scopedCandidate.writerSourceInventory,undefined);
 assert.equal(scopedCandidate.moduleSourceInventory,undefined);
 assert.equal(scopedCandidate.creditR2Module,undefined);
 assert.deepEqual(scopedCandidate.requiredFiles,[]);
 assert.ok(full.reads.includes(fs.realpathSync.native(unrelated).toLowerCase()));
 assert.ok(!scoped.reads.includes(fs.realpathSync.native(unrelated).toLowerCase()));
 assert.ok(scoped.reads.length<full.reads.length);
 t.diagnostic('source reads: full='+full.reads.length+' scoped='+scoped.reads.length);
});
