import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {verifyStagedControllerImports} from '../tools/update.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const controllerDir=path.join(here,'..','controller');

test('verifyStagedControllerImports returns PRE_SWITCH_ESM_IMPORT_VERIFIED for valid staged graph',()=>{
 const stageRoot=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-esm-gate-ok-'));
 try{
  fs.mkdirSync(path.join(stageRoot,'controller'),{recursive:true});
  fs.writeFileSync(path.join(stageRoot,'controller','dep.mjs'),"export const approvedCheckout=()=>true;\n");
  fs.writeFileSync(path.join(stageRoot,'controller','engine.mjs'),"import {approvedCheckout} from './dep.mjs'; export const executeJob=()=>approvedCheckout();\n");
  const result=verifyStagedControllerImports(stageRoot,{nodeBin:process.execPath});
  assert.deepEqual(result,{ok:true,code:'PRE_SWITCH_ESM_IMPORT_VERIFIED'});
 }finally{
  fs.rmSync(stageRoot,{recursive:true,force:true});
 }
});

test('verifyStagedControllerImports rejects staged controller with missing named ESM export',()=>{
 const stageRoot=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-esm-gate-export-'));
 try{
  fs.mkdirSync(path.join(stageRoot,'controller'),{recursive:true});
  fs.writeFileSync(path.join(stageRoot,'controller','ionq-d1-readback-readonly.mjs'),"export const readIonqD1=()=>true;\n");
  fs.writeFileSync(path.join(stageRoot,'controller','sec-directory-d1-readback-readonly.mjs'),"import {approvedCheckout} from './ionq-d1-readback-readonly.mjs'; export const readSec=()=>approvedCheckout();\n");
  fs.writeFileSync(path.join(stageRoot,'controller','engine.mjs'),"import './sec-directory-d1-readback-readonly.mjs'; export const executeJob=()=>{};\n");
  const result=verifyStagedControllerImports(stageRoot,{nodeBin:process.execPath});
  assert.deepEqual(result,{ok:false,code:'CONTROLLER_STAGED_ESM_IMPORT_FAILED'});
 }finally{
  fs.rmSync(stageRoot,{recursive:true,force:true});
 }
});

test('verifyStagedControllerImports rejects staged controller with missing relative module',()=>{
 const stageRoot=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-esm-gate-missing-'));
 try{
  fs.mkdirSync(path.join(stageRoot,'controller'),{recursive:true});
  fs.writeFileSync(path.join(stageRoot,'controller','engine.mjs'),"import './nonexistent-module.mjs'; export const executeJob=()=>{};\n");
  const result=verifyStagedControllerImports(stageRoot,{nodeBin:process.execPath});
  assert.deepEqual(result,{ok:false,code:'CONTROLLER_STAGED_ESM_IMPORT_FAILED'});
 }finally{
  fs.rmSync(stageRoot,{recursive:true,force:true});
 }
});

test('controller entry classifies ESM named-export SyntaxError at ENGINE_IMPORT as CONTROLLER_IMPORT_SYNTAX_ERROR',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-entry-syntax-'));
 try{
  fs.mkdirSync(path.join(root,'controller'));
  for(const file of ['entry.mjs','common.mjs','preimage-manifest-contract.mjs','core-native-readonly.mjs','core-source-context.mjs','fixed-readonly-bytes.mjs'])
   fs.copyFileSync(path.join(controllerDir,file),path.join(root,'controller',file));
  fs.writeFileSync(path.join(root,'controller','ionq-d1-readback-readonly.mjs'),"export const readIonqD1=()=>true;\n");
  fs.writeFileSync(path.join(root,'controller','engine.mjs'),
   "import {approvedCheckout} from './ionq-d1-readback-readonly.mjs'; export const executeJob=()=>approvedCheckout();\n");
  fs.mkdirSync(path.join(root,'config'));
  const repository='ansqhd5774-Choi/zgmini-pc-control';
  fs.writeFileSync(path.join(root,'config','operations.json'),JSON.stringify({
   controlRepository:repository,sourceRepository:'ansqhd5774-Choi/zgmini',
   maxReportBytes:32768,allowedActors:['ansqhd5774-Choi'],operations:{'core-status':{grade:'A',resource:'light',timeoutSeconds:60},
    'writer-install-preimage-readonly':{grade:'A',resource:'light',timeoutSeconds:60}}
  }));
  const paths=['config/operations.json','controller/common.mjs','controller/engine.mjs',
   'controller/entry.mjs','controller/fear-greed-archive-readonly.mjs',
   'controller/ionq-d1-readback-readonly.mjs',
   'controller/operations.mjs','controller/supervisor.mjs',
   'controller/upload.mjs','controller/report-upload-atomic.mjs','controller/worker.mjs',
   'controller/preimage-manifest-contract.mjs','controller/preimage-manifest-stager.mjs',
   'controller/core-native-readonly.mjs','controller/core-source-context.mjs','controller/fixed-readonly-bytes.mjs'];
  for(const rel of paths){
   const file=path.join(root,rel);
   if(!fs.existsSync(file))fs.writeFileSync(file,'export const fixtureOnly=true;\n');
  }
  const controllerFiles=Object.fromEntries(paths.map(rel=>[rel,
   createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex')]));
  fs.writeFileSync(path.join(root,'host.json'),JSON.stringify({
   controllerSourceSha:'b'.repeat(40),controllerFiles
  }));
  const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-test-import-syntax-0001',
   chatId:'chat-test-import-syntax',operation:'core-status',
   sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
  const event=path.join(root,'event.json');
  fs.writeFileSync(event,JSON.stringify({action:'opened',
   sender:{login:'ansqhd5774-Choi',id:327938088},
   repository:{id:1442936296,full_name:repository,private:true,
    owner:{login:'ansqhd5774-Choi',id:327938088}},
   issue:{number:7108,title:'pc-job',user:{login:'ansqhd5774-Choi',id:327938088},labels:[{name:'pc-job'}],
    body:JSON.stringify(request)}}));
  const runId='99999999998',seat='2';
  const env={...process.env,GITHUB_EVENT_PATH:event,GITHUB_REPOSITORY:repository,
   GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_EVENT_NAME:'issues',
   GITHUB_REF:'refs/heads/main',
   GITHUB_WORKFLOW_REF:repository+'/.github/workflows/pc-job.yml@refs/heads/main',
   GITHUB_RUN_ID:runId,GITHUB_RUN_ATTEMPT:'1',RUNNER_NAME:'zgmini-pc-02'};
  const out=spawnSync(process.execPath,[path.join(root,'controller','entry.mjs')],{
   encoding:'utf8',env
  });
  assert.equal(out.status,1,out.stderr);
  const pointerPath=path.join(root,'reports',`${runId}-1-${seat}.json`);
  assert.ok(fs.existsSync(pointerPath),`ENTRY_RECEIPT_MISSING\nSTDERR:\n${out.stderr}\nSTDOUT:\n${out.stdout}`);
  const pointer=JSON.parse(fs.readFileSync(pointerPath,'utf8'));
  assert.equal(pointer.issueNumber,7108);
  assert.equal(pointer.report.status,'BLOCKED');
  assert.equal(pointer.report.code,'CONTROLLER_IMPORT_SYNTAX_ERROR');
  assert.equal(pointer.report.firstFail,'ENGINE_IMPORT');
  assert.equal(pointer.report.operationalWrites,0);
  assert.equal(pointer.report.providerCalls,0);
  assert.equal(pointer.report.d1Writes,0);
  assert.match(out.stdout,/PUBLIC_LOCAL_RESULT_REDACTED/);
  assert.doesNotMatch(out.stdout,/CONTROLLER_IMPORT_SYNTAX_ERROR/);
 }finally{
  fs.rmSync(root,{recursive:true,force:true});
 }
});
