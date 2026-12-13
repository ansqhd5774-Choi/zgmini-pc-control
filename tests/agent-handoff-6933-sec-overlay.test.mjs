// #6933: CI-only source evidence. No operating PC, provider, or D1 access.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {manifestFingerprint,validateControllerImportClosure,validateControllerOnlyInstallDelta} from '../tools/maintenance-contract.mjs';

const target='cc7bba988ee6a2c6b727567805de1ae9dcea2390';
const installed='0f788bf6a6bd8d03c0cc492796b9b0cc66dc8705';
const branch='codex/6933-sec-evidence-b-singleparent-20261213';
const root=new URL('../',import.meta.url);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:10000000}).trimEnd();
const gitBytes=(...args)=>execFileSync('git',args,{cwd:root,encoding:null,timeout:60000,maxBuffer:10000000});
const manifest=JSON.parse(fs.readFileSync(new URL('../approvals/controller-updates/'+target+'.json',import.meta.url),'utf8'));
const pin=JSON.parse(fs.readFileSync(new URL('../approvals/controller-selective-targets/'+target+'.json',import.meta.url),'utf8'));
const expected=['controller/company-sec-evidence-projection.mjs','controller/writer-publication-evidence-readonly.mjs'];

test('#6933 manifest fingerprint and selective pin match exact 2-file scope',()=>{
 assert.equal(manifest.installedSha,installed);
 assert.equal(manifest.targetSha,target);
 assert.deepEqual(manifest.allowFiles.map(x=>x.path),expected);
 assert.equal(manifest.checks.manifestSha256,manifestFingerprint(manifest.allowFiles).sha256);
 assert.equal(pin.installedSha,installed);
 assert.equal(pin.targetSha,target);
 assert.equal(pin.targetBranch,branch);
 assert.equal(pin.sourceMainSha,manifest.selectiveSource.mainSha);
 assert.deepEqual(pin.customPaths,expected);
 assert.deepEqual(pin.allowFiles,manifest.allowFiles);
 assert.equal(pin.approvalRef,manifest.approval.ref);
});

test('#6933 immutable target has one installed parent and exact file SHA-256/import closure',()=>{
 git('fetch','--no-tags','origin',branch);
 assert.equal(git('rev-parse','FETCH_HEAD'),target);
 assert.equal(git('rev-list','--parents','-n','1',target),target+' '+installed);
 const changed=git('diff','--name-only',installed,target,'--').split(/\r?\n/).filter(Boolean);
 assert.deepEqual(changed,expected);
 assert.equal(validateControllerOnlyInstallDelta(changed,manifest.allowFiles),true);
 const paths=git('ls-tree','-r','--name-only',target).split(/\r?\n/).filter(Boolean);
 for(const item of manifest.allowFiles){
  const bytes=gitBytes('show',target+':'+item.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256,item.path);
  assert.deepEqual(bytes,gitBytes('show',manifest.selectiveSource.mainSha+':'+item.path));
 }
 const result=validateControllerImportClosure(paths,expected,p=>gitBytes('show',target+':'+p).toString('utf8'));
 assert.equal(result.status,'VERIFIED');
});
