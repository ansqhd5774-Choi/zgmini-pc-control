import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {manifestFingerprint,validateControllerSelectivePin} from '../tools/maintenance-contract.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const installed='af660c82d22bf2ebb6b765acbc3490b55f9a39d9';
const target='146b11eba9b552235d0fd2031f7570398335350a';
const sourceMain='2d41ff9ad23c59ece366e1b93bdc36296433dcf3';
const targetBranch='codex/7367-installed-hash-observer-af660-preimage-20261214';
const approvalRef='https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7423';
const manifestPath='approvals/controller-updates/'+target+'.json';
const pinPath='approvals/controller-selective-targets/'+target+'.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,timeout:10000,encoding:'utf8'}).trim();
const bytes=(sha,p)=>execFileSync('git',['show',sha+':'+p],{cwd:root,windowsHide:true,timeout:10000,maxBuffer:2_000_000});
const sha256=b=>createHash('sha256').update(b).digest('hex');

test('af660 hash observer overlay is the exact one-file child with pinned manifest',()=>{
 const manifest=read(manifestPath),pin=read(pinPath);
 assert.equal(manifest.schema,'ZGMINI_PC_UPDATE_V1');
 assert.equal(manifest.installedSha,installed);
 assert.equal(manifest.targetSha,target);
 assert.equal(manifest.controllerOnlyInstall,true);
 assert.deepEqual(manifest.allowFiles,[{path:'controller/operations.mjs',sha256:'110c630996ed0d043fd3a503e0af9fe0f204067abac4174570e9e3790306b4dd'}]);
 assert.equal(manifest.approval.grade,'B');
 assert.equal(manifest.approval.scope,'PC_CONTROL_CONTROLLER_UPDATE');
 assert.equal(manifest.approval.ref,approvalRef);
 assert.equal(git('cat-file','-e','3938c7fce4cb9a160094118d6795a4148d42a124:approvals/controller-selective-targets/'+target+'.json'), '');
 assert.deepEqual(manifest.checks,{targetSha:target,status:'PASS',manifestSha256:manifestFingerprint(manifest.allowFiles).sha256});
 assert.deepEqual(manifest.backup,{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installed}});
 assert.equal(manifest.postOperation,'core-status');
 assert.equal(manifest.postSourceBranch,'main');
 assert.equal(manifest.postSourceSha,'0333a6a87f53f0c2178fb49e73c37929630b1c90');
 assert.deepEqual(manifest.selectiveSource,{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',branch:targetBranch,mainSha:sourceMain,customPaths:['controller/operations.mjs']});
 assert.deepEqual(pin,{schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha:installed,targetSha:target,sourceMainSha:sourceMain,targetBranch,customPaths:['controller/operations.mjs'],allowFiles:manifest.allowFiles,approvalRef});
 assert.equal(validateControllerSelectivePin(manifest,pin),true);
 assert.deepEqual(git('rev-list','--parents','-n','1',target).split(' '),[target,installed]);
 assert.deepEqual(git('diff','--name-only',installed,target,'--').split(/\\r?\\n/),['controller/operations.mjs']);
 assert.equal(sha256(bytes(target,'controller/operations.mjs')),manifest.allowFiles[0].sha256);
 assert.equal(git('rev-parse','refs/remotes/origin/'+targetBranch),target);
 assert.equal(git('cat-file','-t',sourceMain),'commit');
});

test('af660 pin fails closed for stale preimage or unapproved extra files',()=>{
 const manifest=read(manifestPath),pin=read(pinPath);
 assert.throws(()=>validateControllerSelectivePin({...manifest,installedSha:'90fe703238c403a23bf67ea07b212d5cb8a26525'},pin),/SELECTIVE_PIN_MISMATCH/);
 assert.throws(()=>validateControllerSelectivePin({...manifest,allowFiles:[...manifest.allowFiles,{path:'controller/common.mjs',sha256:'a'.repeat(64)}]},pin),/SELECTIVE_PIN_MISMATCH/);
});
