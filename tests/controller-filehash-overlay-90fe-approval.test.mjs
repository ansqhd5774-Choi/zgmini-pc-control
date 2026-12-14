import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {manifestFingerprint,validateControllerSelectivePin} from '../tools/maintenance-contract.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const installed='90fe703238c403a23bf67ea07b212d5cb8a26525';
const target='f4d3dac3a5f04e511af861edb3f14413f2d3ae20';
const sourceMain='c2e249ba1b4cf55ae10cba6e91027b7530571567';
const targetBranch='codex/7367-installed-controller-file-pin-90fe-onefile-20261214';
const approvalRef='https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7376';
const manifestPath='approvals/controller-updates/'+target+'.json';
const pinPath='approvals/controller-selective-targets/'+target+'.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,timeout:10000,encoding:'utf8'}).trim();
const bytes=(sha,p)=>execFileSync('git',['show',sha+':'+p],{cwd:root,windowsHide:true,timeout:10000,maxBuffer:2_000_000});
const sha256=b=>createHash('sha256').update(b).digest('hex');

test('file-hash overlay is a one-file child of the latest verified installed Controller SHA',()=>{
 const manifest=read(manifestPath),pin=read(pinPath);
 assert.equal(manifest.schema,'ZGMINI_PC_UPDATE_V1');
 assert.equal(manifest.installedSha,installed);
 assert.equal(manifest.targetSha,target);
 assert.equal(manifest.purpose,'pc-controller-maintenance');
 assert.equal(manifest.controllerOnlyInstall,true);
 assert.deepEqual(manifest.allowFiles,[{path:'controller/operations.mjs',sha256:'f4ba5e2b4902f0b8f72b01cadc21a8e5e7b08b767ca82aef3f94b978e279a1cf'}]);
 assert.equal(manifest.approval.grade,'B');
 assert.equal(manifest.approval.scope,'PC_CONTROL_CONTROLLER_UPDATE');
 assert.equal(manifest.approval.ref,approvalRef);
 assert.deepEqual(manifest.checks,{targetSha:target,status:'PASS',
  manifestSha256:manifestFingerprint(manifest.allowFiles).sha256});
 assert.deepEqual(manifest.backup,{strategy:'VERSIONED_SNAPSHOT',
  rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installed}});
 assert.equal(manifest.postOperation,'core-status');
 assert.equal(manifest.postSourceBranch,'main');
 assert.equal(manifest.postSourceSha,'2b65ad82bbbca82aea8aea83cceacbdecaf0c123');
 assert.deepEqual(manifest.selectiveSource,{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
  branch:targetBranch,mainSha:sourceMain,customPaths:['controller/operations.mjs']});
 assert.deepEqual(pin,{schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha:installed,
  targetSha:target,sourceMainSha:sourceMain,targetBranch,
  customPaths:['controller/operations.mjs'],allowFiles:manifest.allowFiles,approvalRef});
 assert.equal(validateControllerSelectivePin(manifest,pin),true);
 assert.equal(git('rev-parse','refs/remotes/origin/'+targetBranch),target);
 assert.deepEqual(git('rev-list','--parents','-n','1',target).split(' '),[target,installed]);
 assert.deepEqual(git('diff','--name-only',installed,target,'--').split(/\r?\n/),['controller/operations.mjs']);
 assert.equal(sha256(bytes(target,'controller/operations.mjs')),manifest.allowFiles[0].sha256);
 assert.equal(git('cat-file','-t',sourceMain),'commit');
});

test('the selective pin rejects an old preimage or any extra file',()=>{
 const manifest=read(manifestPath),pin=read(pinPath);
 assert.throws(()=>validateControllerSelectivePin({...manifest,installedSha:'6904ff88b0afb9e17076556b604f0d18c112a067'},pin),/SELECTIVE_PIN_MISMATCH/);
 assert.throws(()=>validateControllerSelectivePin({...manifest,allowFiles:[...manifest.allowFiles,
  {path:'controller/common.mjs',sha256:'a'.repeat(64)}]},pin),/SELECTIVE_PIN_MISMATCH/);
});
