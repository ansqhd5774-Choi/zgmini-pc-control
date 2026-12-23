import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {validateRequest} from '../controller/common.mjs';
import {runOperation} from '../controller/operations.mjs';
import {CORE8_PROBE_SOURCE as sourceSha} from '../controller/core8-2490-probe-contract.mjs';
const branch='feat/2490-us-fund-flows-core8-20261222',entrypoint='scripts/pc-writer/fund-flow-core8-cli.mjs';
const request={schema:'ZGMINI_PC_JOB_V1',requestId:'core8-fixture-01',chatId:'core8',operation:'core8-2490-isolated-probe',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:branch,sourceSha};
const policy={sourceRepository:request.sourceRepository,operations:{[request.operation]:{grade:'A',resource:'light',timeoutSeconds:210}},mutationsEnabled:false};
const hash=b=>createHash('sha256').update(b).digest('hex');
test('Core8 request binds exact source and rejects extra arguments',()=>{
 assert.deepEqual(validateRequest(request,policy),request);
 assert.throws(()=>validateRequest({...request,sourceSha:'a'.repeat(40)},policy),/CORE8_PROBE_CONTRACT/);
 assert.throws(()=>validateRequest({...request,sourceBranch:'main'},policy),/CORE8_PROBE_CONTRACT/);
 assert.throws(()=>validateRequest({...request,args:['other']},policy),/REQUEST_FIELDS/);
});
test('Core8 operation dispatch executes actual child in temporary environment',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'core8-dispatch-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work'),dataRoot=path.join(root,'data'),approvedRoot=path.join(root,'approved');
 fs.mkdirSync(workspace);fs.mkdirSync(dataRoot);
 const result={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false,sqliteReopened:true,receipts:[{},{},{},{}],series:{a:{},b:{},c:{},d:{}},batchSha256:'a'.repeat(64)}};
 const code="import path from 'node:path';if(process.argv.slice(2).join(' ')!=='--funding-probe'||process.env.ZGMINI_PC_HOME!==process.env.TEMP||path.basename(process.env.TEMP)!=='core8-temp'||process.env.GITHUB_TOKEN)throw Error('fixture mismatch');console.log("+JSON.stringify(JSON.stringify(result))+");";
 const files={};
 for(const rel of [entrypoint,'scripts/pc-writer/fund-flow-core8-isolated-probe.mjs','scripts/pc-writer/fund-flow-core8-provider.mjs']){
  const target=path.join(approvedRoot,'source',rel),bytes=rel===entrypoint?code:'fixture';fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);files[rel]=hash(bytes);
 }
 const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files});fs.writeFileSync(path.join(approvedRoot,'manifest.json'),raw);
 const host={approvedSources:{[sourceSha]:{root:approvedRoot,branch,entrypoint,manifestSha256:hash(raw)}}};
 assert.deepEqual(await runOperation(request,{host,workspace,dataRoot,policy}),result);
 assert.deepEqual(fs.readdirSync(dataRoot),[]);
});

test('Core8 child diagnostics preserve exact HTTP and stage codes without leaking stderr',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'core8-diagnostic-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const approvedRoot=path.join(root,'approved'),files={};
 for(const rel of [entrypoint,'scripts/pc-writer/fund-flow-core8-isolated-probe.mjs','scripts/pc-writer/fund-flow-core8-provider.mjs']){
 const target=path.join(approvedRoot,'source',rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,'fixture');files[rel]=hash('fixture');
 }
 const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files});fs.writeFileSync(path.join(approvedRoot,'manifest.json'),raw);
 const host={approvedSources:{[sourceSha]:{root:approvedRoot,branch,entrypoint,manifestSha256:hash(raw)}}};
 const {runApprovedCore8Probe}=await import('../controller/core8-2490-probe-runner.mjs');
 for(const [i,[stderr,expected]] of [['CORE8_PROVIDER_HTTP_503\n','CORE8_PROVIDER_HTTP_503'],['CORE8_SQLITE_INIT_FAILED','CORE8_SQLITE_INIT_FAILED'],['CORE8_PROVIDER_HTTP_503 token=fixture-secret','CORE8_CHILD_FAILED'],['token=fixture-secret','CORE8_CHILD_FAILED'],['CORE8_PROVIDER_HTTP_200','CORE8_CHILD_FAILED']].entries()){
 const workspace=path.join(root,'work-'+i);fs.mkdirSync(workspace);
 await assert.rejects(runApprovedCore8Probe({sourceSha},{host,workspace,exec:async()=>{throw Object.assign(new Error('fixture-secret'),{stderr});}}),e=>e.code===expected&&e.message===expected&&!String(e.stack).includes('fixture-secret'));
 }
});
