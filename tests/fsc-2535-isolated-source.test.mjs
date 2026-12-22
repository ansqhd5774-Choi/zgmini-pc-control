import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {copyApprovedFscSource} from '../controller/fsc-2535-isolated-source.mjs';
import {FSC_PROBE_SOURCE as sourceSha} from '../controller/fsc-2535-probe-contract.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-test-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work');fs.mkdirSync(workspace);
 const entrypoint='scripts/pc-writer/collect-local.mjs',branch='feat/2535-kr-fear-greed-commercial-data-20261222';
 const files={};
 for(const name of [entrypoint,'scripts/pc-writer/fsc-2535-probe-local.mjs','scripts/pc-writer/fsc-2535-probe.mjs']){
 const p=path.join(root,'source',name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,'fixture');files[name]=hash('fixture');
 }
 const manifest={sourceSha,sourceBranch:branch,entrypoint,files};
 const approved={root,branch,entrypoint};
 const seal=()=>{const raw=JSON.stringify(manifest);fs.writeFileSync(path.join(root,'manifest.json'),raw);approved.manifestSha256=hash(raw);};seal();
 return {root,manifest,seal,input:{host:{approvedSources:{[sourceSha]:approved}},workspace,sourceSha}};
}
test('FSC copies verified manifest files only',t=>{const f=fixture(t);const result=copyApprovedFscSource(f.input);assert.equal(result.verifiedFileCount,3);assert.equal(fs.readFileSync(result.entrypoint,'utf8'),'fixture');});
test('FSC rejects manifest drift',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.root,'manifest.json'),' ');assert.throws(()=>copyApprovedFscSource(f.input),/FSC_MANIFEST_DRIFT/);});
test('FSC rejects source drift',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.root,'source',f.manifest.entrypoint),'x');assert.throws(()=>copyApprovedFscSource(f.input),/FSC_SOURCE_FILE_DRIFT/);});
test('FSC rejects path traversal even in sealed manifest',t=>{const f=fixture(t);f.manifest.files['lib/../../escape']=hash('fixture');f.seal();assert.throws(()=>copyApprovedFscSource(f.input),/FSC_FILE_PATH_INVALID/);});
