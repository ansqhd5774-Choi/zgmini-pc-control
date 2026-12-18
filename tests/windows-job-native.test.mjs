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
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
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
async function tree(f){
 await until(()=>fs.existsSync(f.output)&&fs.existsSync(f.output+'.child'));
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
test('timeout terminates inherited process tree with zero active processes',{skip:!windows,timeout:40000},async t=>{
 const f=fixture(t,'hold'),r=launch(t,f,8000),ids=await tree(f);
 assert.equal(gone(ids.parent),false);assert.equal(gone(ids.child),false);
 proof(await r.done,1,true);await until(()=>gone(ids.parent)&&gone(ids.child));assert.equal(fs.existsSync(f.output+'.done'),false);
});
test('launcher death closes job and kills inherited process tree',{skip:!windows,timeout:40000},async t=>{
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
