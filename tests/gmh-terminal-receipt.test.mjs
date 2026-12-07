import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {encodeGmhRetireResult,persistGmhRetireResult} from '../tools/gmh-task-retire-once.mjs';
import {parseGmhRetireResult} from '../tools/gmh-task-retire-report.mjs';
const result={requestId:'19800000-0000-4000-8000-202612070012',status:'PASS',taskChanges:1,taskDisabled:true};
test('executor result is standard JSON; reporter accepts exactly the historical suffix without changing nested strings',()=>{
 assert.deepEqual(JSON.parse(encodeGmhRetireResult(result)),result);
 assert.deepEqual(parseGmhRetireResult(encodeGmhRetireResult(result)),result);
 assert.deepEqual(parseGmhRetireResult(JSON.stringify(result)+'\\n'),result);
 assert.equal(parseGmhRetireResult(JSON.stringify(result)+'\\nextra'),null);
 assert.equal(parseGmhRetireResult('x'.repeat(8193)),null);
 const nested={...result,value:'literal\\n'};
 assert.deepEqual(parseGmhRetireResult(JSON.stringify(nested)+'\\n'),nested);
});
test('terminal receipt survives Runner temp removal and cannot overwrite the original one-shot result',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'gmh-terminal-'));
 try{
  fs.mkdirSync(path.join(root,result.requestId));
  persistGmhRetireResult(result,{temp:root,root});
  fs.unlinkSync(path.join(root,'gmh-task-retire-result.json'));
  const terminal=path.join(root,result.requestId,'result.json');
  assert.deepEqual(JSON.parse(fs.readFileSync(terminal,'utf8')),result);
  assert.throws(()=>persistGmhRetireResult({...result,status:'FAIL'},{temp:root,root}),{code:'EEXIST'});
  assert.deepEqual(JSON.parse(fs.readFileSync(terminal,'utf8')),result);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
