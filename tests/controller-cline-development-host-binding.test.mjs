import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
 runDevelopmentHost,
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