import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';

import {
 runDevelopmentHost,
 executeBoundHost,
 filterEnvironment
} from '../controller/cline-development-host.mjs';

function workspace(){
 return fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-6568-host-test-')
 );
}

test('01 relative workspace rejected',async()=>{
 const value=await runDevelopmentHost(
  {},'relative-workspace'
 );

 assert.equal(value.status,'BLOCKED');
 assert.equal(
  value.code,'DEV_HOST_WORKSPACE_INVALID'
 );
});

test('02 missing workspace rejected',async()=>{
 const root=workspace();

 try{
  const value=await runDevelopmentHost(
   {},path.join(root,'missing')
  );

  assert.equal(value.status,'BLOCKED');
  assert.equal(
   value.code,'DEV_HOST_WORKSPACE_INVALID'
  );
 }finally{
  fs.rmdirSync(root);
 }
});

test('03 file cannot become workspace',async()=>{
 const root=workspace();
 const file=path.join(root,'fixture.txt');

 try{
  fs.writeFileSync(file,'synthetic');

  const value=await runDevelopmentHost({},file);

  assert.equal(value.status,'BLOCKED');
  assert.equal(
   value.code,'DEV_HOST_WORKSPACE_INVALID'
  );
 }finally{
  fs.rmSync(root,{recursive:true});
 }
});

test('04 fixed child actually executes without provider', {skip:process.platform!=='win32'?'Requires the registered Windows Node runtime':''}, async()=>{
 const root=workspace();

 try{
  const value=await runDevelopmentHost({},root);

  assert.equal(
   value.status,'COMPLETED'
  );

  assert.equal(value.terminationVerified,true);

  const child=JSON.parse(value.stdout);

  assert.equal(child.status,'REJECTED');
  assert.equal(
   child.code,'INVALID_INPUT_ENVELOPE'
  );

  assert.deepEqual(fs.readdirSync(root),[]);

 }finally{
  fs.rmSync(root,{recursive:true});
 }
});

test('05 executable override refused before spawn',async()=>{
 const root=workspace();

 try{
  const value=await runDevelopmentHost(
   {executable:'invalid-executable'},root
  );

  assert.equal(value.status,'REJECTED');
  assert.equal(value.code,'EXECUTION_OVERRIDE');

  assert.deepEqual(fs.readdirSync(root),[]);
 }finally{
  fs.rmSync(root,{recursive:true});
 }
});

test('06 credential environment excluded',()=>{
 const env=filterEnvironment({
  SystemRoot:'C:\\Windows',
  GITHUB_TOKEN:'synthetic-token',
  GH_TOKEN:'synthetic-token',
  OPENAI_API_KEY:'synthetic-token',
  OLLAMA_HOST:'unapproved-host'
 });

 for(const key of [
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'OPENAI_API_KEY',
  'OLLAMA_HOST'
 ]){
  assert.equal(Object.hasOwn(env,key),false);
 }
});

test('07 bounded stderr stage marker survives Host timeout without exposing raw stderr',async()=>{
 const child=new EventEmitter();
 child.stdout=new PassThrough();
 child.stderr=new PassThrough();
 child.stdin=new PassThrough();
 child.pid=12345;
 let killCount=0,cleanupCount=0;
 const scheduled=[];
 child.kill=()=>{
  killCount++;
  child.emit('close',null,'SIGTERM');
  return true;
 };
 const timers={
  setTimeout(fn,ms){const item={fn,ms};scheduled.push(item);return item;},
  clearTimeout(){}
 };
 const resultPromise=executeBoundHost({request:{id:'synthetic'}},{
  spawn(){return child;},
  createTemp(){return 'C:\\TEMP\\synthetic-cline-host-stage';},
  cleanupTemp(){cleanupCount++;},
  env:{},
  timers
 });
 child.stderr.write('PRIVATE_TOKEN=never-return-this\\n');
 child.stderr.write('ZGMINI_CLINE_STAGE_V1 {"stage":"SDK_AGENT_RUN_STARTED"}\\n');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(scheduled.length,1);
 scheduled[0].fn();
 const result=await resultPromise;
 assert.equal(result.status,'FAILED');
 assert.equal(result.code,'TIMEOUT');
 assert.equal(result.signal,'SIGTERM');
 assert.equal(result.terminationVerified,true);
 assert.equal(result.lastStage,'SDK_AGENT_RUN_STARTED');
 assert.equal(killCount,1);
 assert.equal(cleanupCount,1);
 assert.equal(JSON.stringify(result).includes('PRIVATE_TOKEN'),false);
});
