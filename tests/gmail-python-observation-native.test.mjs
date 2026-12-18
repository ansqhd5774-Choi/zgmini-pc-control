import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync,spawn} from 'node:child_process';
import {observationSource} from '../tools/gmail-python-observation.mjs';
const win=process.platform==='win32';
const exe=path.join(process.env.SystemRoot??'','System32','WindowsPowerShell','v1.0','powershell.exe');
const args=s=>['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(s,'utf16le').toString('base64')];
function fixture(t){
 const dir=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'zgmini-observe-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100}));
 const file=path.join(dir,'fixture.exe');fs.copyFileSync(process.execPath,file);
 const pin=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 return {dir,file,pin};
}
function env(file,pin){return {...process.env,ZGMINI_LOCK_FILE:file,ZGMINI_LOCK_PIN:pin};}
function run(file,pin){return spawnSync(exe,args(observationSource()),{env:env(file,pin),encoding:'utf8',timeout:40000});}
function receipt(r){assert.equal(r.status,0,JSON.stringify({stderr:r.stderr,error:r.error?.message}));assert.equal(r.stderr,'');return JSON.parse(r.stdout);}
test('native observation hashes locked PE and returns real identity',{skip:!win,timeout:60000},t=>{
 const f=fixture(t),v=receipt(run(f.file,f.pin));
 assert.equal(v.path,f.file);assert.equal(v.sha256,f.pin);assert.equal(v.links,1);assert.match(v.fileId,/^[a-f0-9]{16}$/);assert.notEqual(v.fileId,'0000000000000000');assert.equal(v.versionKind,'PE_PRODUCT_VERSION');assert.match(v.version,/^\d+\.\d+\.\d+$/);
 fs.renameSync(f.file,f.file+'.moved');
});
test('native observation rejects incorrect digest',{skip:!win,timeout:60000},t=>{const f=fixture(t),r=run(f.file,'0'.repeat(64));assert.equal(r.status,1);assert.equal(r.stdout.trim(),'');});
test('native observation rejects hardlinked PE',{skip:!win,timeout:60000},t=>{const f=fixture(t);fs.linkSync(f.file,path.join(f.dir,'alias.exe'));const r=run(f.file,f.pin);assert.equal(r.status,1);assert.equal(r.stdout.trim(),'');});
test('native observation rejects junction ancestor',{skip:!win,timeout:60000},t=>{const f=fixture(t);const target=path.join(f.dir,'target');fs.mkdirSync(target);fs.renameSync(f.file,path.join(target,'fixture.exe'));const alias=path.join(f.dir,'alias');fs.symlinkSync(target,alias,'junction');const r=run(path.join(alias,'fixture.exe'),f.pin);assert.equal(r.status,1);assert.equal(r.stdout.trim(),'');});
test('native observation lock prevents write and rename until release',{skip:!win,timeout:60000},async t=>{
 const f=fixture(t);
 // Test-only pause after receipt while the production lock handles remain open.
 const source=observationSource().replace('  # Observation completes without retaining a live lock.','  [void][Console]::ReadLine()');
 assert.notEqual(source,observationSource());
 const child=spawn(exe,args(source),{env:env(f.file,f.pin),stdio:['pipe','pipe','pipe']});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
 t.after(async()=>{if(child.exitCode===null){child.kill();await closed;}});
 let out='',err='';
 child.stderr.on('data',b=>err+=b);
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('receipt timeout '+err)),40000);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('close',code=>{clearTimeout(timer);reject(Error('early exit '+code+' '+err));});
  child.stdout.on('data',b=>{out+=b;if(out.includes('\n')){clearTimeout(timer);resolve();}});
 });
 assert.equal(JSON.parse(out).sha256,f.pin);
 assert.throws(()=>fs.openSync(f.file,'r+'));
 assert.throws(()=>fs.renameSync(f.file,f.file+'.moved'));
 child.stdin.end('\n');assert.deepEqual(await closed,{code:0,signal:null});assert.equal(err,'');
 fs.renameSync(f.file,f.file+'.moved');
});
