import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {copyApprovedCore8Source} from '../controller/core8-2490-isolated-source.mjs';
import {CORE8_PROBE_SOURCE as sourceSha} from '../controller/core8-2490-probe-contract.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-test-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work');fs.mkdirSync(workspace);
 const entrypoint='scripts/pc-writer/fund-flow-core8-cli.mjs',branch='feat/2490-us-fund-flows-core8-20261222';
 const files={};
 for(const name of [entrypoint,'scripts/pc-writer/fund-flow-core8-isolated-probe.mjs','scripts/pc-writer/fund-flow-core8-provider.mjs']){
 const p=path.join(root,'source',name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,'fixture');files[name]=hash('fixture');
 }
 const manifest={sourceSha,sourceBranch:branch,entrypoint,files};
 const approved={root,branch,entrypoint};
 const seal=()=>{const raw=JSON.stringify(manifest);fs.writeFileSync(path.join(root,'manifest.json'),raw);approved.manifestSha256=hash(raw);};seal();
 return {root,manifest,seal,input:{host:{approvedSources:{[sourceSha]:approved}},workspace,sourceSha}};
}
test('CORE8 copies verified manifest files only',t=>{const f=fixture(t);const result=copyApprovedCore8Source(f.input);assert.equal(result.verifiedFileCount,3);assert.equal(fs.readFileSync(result.entrypoint,'utf8'),'fixture');});
test('CORE8 rejects manifest drift',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.root,'manifest.json'),' ');assert.throws(()=>copyApprovedCore8Source(f.input),/CORE8_MANIFEST_DRIFT/);});
test('CORE8 rejects source drift',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.root,'source',f.manifest.entrypoint),'x');assert.throws(()=>copyApprovedCore8Source(f.input),/CORE8_SOURCE_FILE_DRIFT/);});
test('CORE8 rejects path traversal even in sealed manifest',t=>{const f=fixture(t);f.manifest.files['lib/../../escape']=hash('fixture');f.seal();assert.throws(()=>copyApprovedCore8Source(f.input),/CORE8_FILE_PATH_INVALID/);});
