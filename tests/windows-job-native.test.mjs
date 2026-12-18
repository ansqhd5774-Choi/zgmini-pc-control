import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {WINDOWS_JOB_SOURCE} from '../controller/windows-job-source.mjs';

const windows=process.platform==='win32';
const python=process.env.ZGMINI_NATIVE_TEST_PYTHON;
const workerSource = "import fs from 'node:fs';\nimport {spawn} from 'node:child_process';\nconst [input,output]=process.argv.slice(2);\nconst mode=fs.readFileSync(input,'utf8');\nif(mode==='normal'||mode==='failure'){fs.writeFileSync(output,'ran');process.exit(mode==='failure'?7:0);}\nconst child=spawn(process.execPath,['-e',\"const fs=require('node:fs');fs.writeFileSync(process.argv[1]+'.child',String(process.pid));setTimeout(()=>fs.writeFileSync(process.argv[1]+'.done','done'),Number(process.argv[2]));\",output,mode==='early'?'1500':'60000'],{stdio:'ignore',windowsHide:true,detached:mode==='early'});\nfs.writeFileSync(output,JSON.stringify({parent:process.pid,child:child.pid}));\nchild.unref();\nif(mode==='early'){const timer=setInterval(()=>{if(fs.existsSync(output+'.child')){clearInterval(timer);process.exit(0);}},10);setTimeout(()=>process.exit(9),5000).unref();}else setTimeout(()=>{},60000);\n";
function fixture(t,mode){
 assert.ok(python&&path.isAbsolute(python),'explicit Windows Python required');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-job-test-'));
 const worker=path.join(dir,'worker.mjs'),input=path.join(dir,'input'),output=path.join(dir,'output');
 fs.writeFileSync(worker,workerSource);fs.writeFileSync(input,mode);
 t.after(async()=>{for(let i=0;i<50;i++){try{fs.rmSync(dir,{recursive:true,force:true});return;}catch(e){if(!['EPERM','EBUSY','ENOTEMPTY'].includes(e.code)||i===49)throw e;await delay(100);}}});
 return {dir,worker,input,output};
}
function launch(t,f,ms,source=WINDOWS_JOB_SOURCE){
 const env=Object.fromEntries(['SystemRoot','WINDIR','ComSpec','TEMP','TMP','PATH'].filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
 const p=spawn(python,['-I','-S','-B','-',process.execPath,f.worker,f.input,f.output,String(ms)],{cwd:f.dir,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
 let stdout='',stderr='';
 p.stdout.on('data',b=>stdout+=b);p.stderr.on('data',b=>stderr+=b);
 p.stdin.on('error',()=>{});
 const done=new Promise((resolve,reject)=>{p.once('error',reject);p.once('close',(code,signal)=>resolve({code,signal,stdout,stderr}));});
 done.catch(()=>{});
 const timer=setTimeout(()=>p.kill(),ms+20000);
 done.then(()=>clearTimeout(timer),()=>clearTimeout(timer));
 t.after(async()=>{if(p.exitCode===null&&p.signalCode===null)p.kill();await done;});
 p.stdin.end(source);
 return {p,done};
}
function proof(r,code,timedOut=false){
 assert.equal(r.code,0,r.stderr+' '+r.stdout);assert.equal(r.signal,null);assert.equal(r.stderr,'');
 assert.deepEqual(JSON.parse(r.stdout),{schema:'ZGMINI_WINDOWS_JOB_V1',terminationVerified:true,timedOut,exitCode:code,activeProcesses:0});
}
async function until(fn,ms=10000){
 const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(25);}assert.fail('condition deadline exceeded');
}
function gone(pid){try{process.kill(pid,0);return false;}catch(e){if(e.code==='ESRCH')return true;throw e;}}
async function tree(f,ms=10000,broker=null){
 if(broker){
  await Promise.race([until(()=>fs.existsSync(f.output)&&fs.existsSync(f.output+'.child'),ms),broker.done.then(r=>{throw new Error('Broker exited before worker observation: '+JSON.stringify(r));})]);
 }
 await until(()=>fs.existsSync(f.output)&&fs.existsSync(f.output+'.child'),ms);
 const ids=JSON.parse(fs.readFileSync(f.output,'utf8'));
 assert.equal(Number(fs.readFileSync(f.output+'.child','utf8')),ids.child);
 assert.ok(ids.parent>0&&ids.child>0&&ids.parent!==ids.child);
 return ids;
}
test('native ABI and normal termination proof',{skip:!windows,timeout:30000},async t=>{
 const f=fixture(t,'normal');proof(await launch(t,f,10000).done,0);assert.equal(fs.readFileSync(f.output,'utf8'),'ran');
});
test('nonzero worker exit remains nonzero in verified receipt',{skip:!windows,timeout:30000},async t=>{
 const f=fixture(t,'failure');proof(await launch(t,f,10000).done,7);
});
test('parent exit does not release job while inherited child remains',{skip:!windows,timeout:30000},async t=>{
 const f=fixture(t,'early'),r=launch(t,f,10000);
 const ids=await tree(f);await until(()=>gone(ids.parent));assert.equal(gone(ids.child),false);assert.equal(fs.existsSync(f.output+'.done'),false);
 proof(await r.done,0);assert.equal(fs.readFileSync(f.output+'.done','utf8'),'done');
 await until(()=>gone(ids.parent)&&gone(ids.child));
});
test('timeout terminates inherited process tree with zero active processes',{skip:!windows,timeout:100000},async t=>{
 const f=fixture(t,'hold'),r=launch(t,f,8000),ids=await tree(f);
 assert.equal(gone(ids.parent),false);assert.equal(gone(ids.child),false);
 proof(await r.done,1,true);await until(()=>gone(ids.parent)&&gone(ids.child));assert.equal(fs.existsSync(f.output+'.done'),false);
});
test('launcher death closes job and kills inherited process tree',{skip:!windows,timeout:100000},async t=>{
 const f=fixture(t,'hold'),r=launch(t,f,20000),ids=await tree(f);
 assert.equal(gone(ids.parent),false);assert.equal(gone(ids.child),false);
 assert.equal(r.p.kill(),true);const result=await r.done;assert.notEqual(result.code,0);assert.equal(result.stdout,'');
 await until(()=>gone(ids.parent)&&gone(ids.child));assert.equal(fs.existsSync(f.output+'.done'),false);
});
for(const [name,from,to] of [['ABI mismatch','(Startup,104)','(Startup,105)'],['attribute registration failure','0x0002000D','0xFFFFFFFF']]){
 test(name+' blocks worker before execution',{skip:!windows,timeout:30000},async t=>{
  const f=fixture(t,'normal');assert.equal(WINDOWS_JOB_SOURCE.split(from).length,2);
  const r=await launch(t,f,10000,WINDOWS_JOB_SOURCE.replace(from,to)).done;
  assert.equal(r.code,1);assert.equal(JSON.parse(r.stdout).terminationVerified,false);assert.equal(fs.existsSync(f.output),false);
 });
}

import {createHash} from 'node:crypto';
import {brokerEnvironment,validateOuterJobReceipt} from '../controller/windows-job-launcher.mjs';
import {WINDOWS_OUTER_JOB_LOCK_SOURCE} from '../controller/windows-outer-job-lock-source.mjs';

test('outer broker requires both proofs and clean exit',()=>{
 const inner=JSON.stringify({schema:'ZGMINI_WINDOWS_JOB_V1',terminationVerified:true,timedOut:false,exitCode:0,activeProcesses:0});
 assert.ok(validateOuterJobReceipt(inner+'\nZGMINI_OUTER_JOB_ZERO_V1\n',0,null));
 assert.equal(validateOuterJobReceipt(inner,0,null),null);
 assert.equal(validateOuterJobReceipt(inner+'\nZGMINI_OUTER_JOB_ZERO_V1',1,null),null);
 assert.equal(validateOuterJobReceipt(inner+'\nZGMINI_OUTER_JOB_ZERO_V1\nextra',0,null),null);
});
test('broker environment excludes unapproved variables',()=>{
 const e=brokerEnvironment({SystemRoot:'C:\\Windows',PATH:'C:\\Node',PYTHONPATH:'bad',ZGMINI_LOCK_PIN:'bad',GH_TOKEN:'bad'},'C:\\Python\\python.exe','a'.repeat(64),['-I','-'],'C:\\Temp');
 assert.ok(e);assert.equal(e.PYTHONPATH,undefined);assert.equal(e.GH_TOKEN,undefined);assert.equal(e.ZGMINI_LOCK_PIN,'a'.repeat(64));
});
function outer(t,f,ms,pin,executable=python){
 const env=brokerEnvironment(process.env,executable,pin??createHash('sha256').update(fs.readFileSync(executable)).digest('hex'),['-I','-S','-B','-',process.execPath,f.worker,f.input,f.output,String(ms)],f.dir);
 assert.ok(env);
 const exe=path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const p=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(WINDOWS_OUTER_JOB_LOCK_SOURCE,'utf16le').toString('base64')],{cwd:f.dir,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
 let stdout='',stderr='';p.stdout.on('data',b=>stdout+=b);p.stderr.on('data',b=>stderr+=b);p.stdin.on('error',()=>{});
 const done=new Promise((resolve,reject)=>{p.once('error',reject);p.once('close',(code,signal)=>resolve({code,signal,stdout,stderr}));});done.catch(()=>{});
 t.after(async()=>{if(p.exitCode===null&&p.signalCode===null)p.kill();await done;});p.stdin.end(WINDOWS_JOB_SOURCE);return {p,done};
}
test('outer broker native normal proof',{skip:!windows,timeout:100000},async t=>{
 const f=fixture(t,'normal'),r=await outer(t,f,10000).done;
 assert.equal(r.stderr,'');assert.equal(validateOuterJobReceipt(r.stdout,r.code,r.signal)?.exitCode,0,JSON.stringify(r));assert.equal(fs.readFileSync(f.output,'utf8'),'ran');
});
test('outer broker rejects wrong executable digest',{skip:!windows,timeout:100000},async t=>{
 const f=fixture(t,'normal'),r=await outer(t,f,10000,'0'.repeat(64)).done;
 assert.notEqual(r.code,0);assert.equal(validateOuterJobReceipt(r.stdout,r.code,r.signal),null);assert.equal(fs.existsSync(f.output),false);
});
test('outer broker death terminates nested process tree',{skip:!windows,timeout:70000},async t=>{
 const f=fixture(t,'hold'),r=outer(t,f,20000),ids=await tree(f,45000,r);
 assert.equal(r.p.kill(),true);const result=await r.done;assert.equal(validateOuterJobReceipt(result.stdout,result.code,result.signal),null);
 await until(()=>gone(ids.parent)&&gone(ids.child));assert.equal(fs.existsSync(f.output+'.done'),false);
});

import {acquirePythonFileLock} from '../controller/windows-job-launcher.mjs';

test('native path locks deny executable mutation and ancestor rename until release',{skip:!windows,timeout:100000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-lock-test-'));
 const parent=path.join(dir,'parent'),file=path.join(parent,'fixture.exe'),moved=path.join(dir,'moved');
 fs.mkdirSync(parent);fs.writeFileSync(file,'fixture');
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const pin=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 const lock=await acquirePythonFileLock(file,pin,process.env);
 assert.ok(lock,'native lock must be acquired');
 try{
  assert.equal(lock.executionAuthorized,false);
  assert.throws(()=>fs.writeFileSync(file,'replacement'));
  assert.throws(()=>fs.unlinkSync(file));
  assert.throws(()=>fs.renameSync(file,file+'.old'));
  assert.throws(()=>fs.renameSync(parent,moved));
  assert.equal(fs.readFileSync(file,'utf8'),'fixture');
 }finally{await lock.release();}
 fs.renameSync(parent,moved);
 fs.writeFileSync(path.join(moved,'fixture.exe'),'replacement');
 assert.equal(fs.readFileSync(path.join(moved,'fixture.exe'),'utf8'),'replacement');
});
test('native path locks reject ancestor junction before approval',{skip:!windows,timeout:100000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-junction-test-'));
 const target=path.join(dir,'target'),link=path.join(dir,'link');
 fs.mkdirSync(target);fs.writeFileSync(path.join(target,'fixture.exe'),'fixture');
 fs.symlinkSync(target,link,'junction');
 t.after(()=>{fs.unlinkSync(link);fs.rmSync(dir,{recursive:true,force:true});});
 const pin=createHash('sha256').update('fixture').digest('hex');
 const baseline=await acquirePythonFileLock(path.join(target,'fixture.exe'),pin,process.env);
 assert.ok(baseline,'ordinary path must succeed');await baseline.release();
 const lock=await acquirePythonFileLock(path.join(link,'fixture.exe'),pin,process.env);
 if(lock)await lock.release();
 assert.equal(lock,null);
});

test('integrated outer broker holds executable and ancestor locks during worker execution',{skip:!windows,timeout:100000},async t=>{
 const f=fixture(t,'hold');
 const parent=path.join(f.dir,'runtime'),moved=path.join(f.dir,'runtime-moved');
 // Copy the complete interpreter directory so DLL and standard library resolution remain local.
 fs.cpSync(path.dirname(python),parent,{recursive:true});
 const executable=path.join(parent,path.basename(python));
 const pin=createHash('sha256').update(fs.readFileSync(executable)).digest('hex');
 const r=outer(t,f,20000,pin,executable),ids=await tree(f,45000,r);
 assert.throws(()=>fs.openSync(executable,'r+'));
 assert.throws(()=>fs.unlinkSync(executable));
 assert.throws(()=>fs.renameSync(executable,executable+'.old'));
 assert.throws(()=>fs.renameSync(parent,moved));
 assert.equal(createHash('sha256').update(fs.readFileSync(executable)).digest('hex'),pin);
 assert.equal(r.p.kill(),true);
 const result=await r.done;
 assert.equal(validateOuterJobReceipt(result.stdout,result.code,result.signal),null);
 await until(()=>gone(ids.parent)&&gone(ids.child));
 fs.renameSync(parent,moved);
});

test('outer broker PowerShell source parses before native execution',{skip:!windows},async()=>{
 const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const command='$s=[Console]::In.ReadToEnd(); $tokens=$null; $errors=$null; [void][System.Management.Automation.Language.Parser]::ParseInput($s,[ref]$tokens,[ref]$errors); if($errors.Count){$errors | ForEach-Object { [Console]::Error.WriteLine($_.ErrorId) }; exit 1}';
 const p=spawn(exe,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(command,'utf16le').toString('base64')],{stdio:['pipe','pipe','pipe'],windowsHide:true});
 let err='';p.stderr.on('data',b=>err+=b);const done=new Promise((resolve,reject)=>{p.once('error',reject);p.once('close',resolve);});p.stdin.end(WINDOWS_OUTER_JOB_LOCK_SOURCE);assert.equal(await done,0,err);
});
