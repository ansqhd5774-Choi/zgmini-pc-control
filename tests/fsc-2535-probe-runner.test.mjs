import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {runApprovedFscProbe} from '../controller/fsc-2535-probe-runner.mjs';
import {FSC_PROBE_SOURCE as sourceSha} from '../controller/fsc-2535-probe-contract.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
test('FSC runner copies approved source and invokes isolated child with existing provider location',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-runner-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work'),dataRoot=path.join(root,'data'),approvedRoot=path.join(root,'approved');
 fs.mkdirSync(workspace);fs.mkdirSync(path.join(dataRoot,'pc-writer'),{recursive:true});
 fs.writeFileSync(path.join(dataRoot,'pc-writer','providers.env'),'FSC_FIXTURE=not-a-secret');
 const entrypoint='scripts/pc-writer/collect-local.mjs',branch='feat/2535-kr-fear-greed-commercial-data-20261222',files={};
 for(const rel of [entrypoint,'scripts/pc-writer/fsc-2535-probe-local.mjs','scripts/pc-writer/fsc-2535-probe.mjs']){
  const target=path.join(approvedRoot,'source',rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,'fixture');files[rel]=hash('fixture');
 }
 const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files});fs.writeFileSync(path.join(approvedRoot,'manifest.json'),raw);
 const host={approvedSources:{[sourceSha]:{root:approvedRoot,branch,entrypoint,manifestSha256:hash(raw)}}};
 const expected={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false}};
 let calls=0;
 const actual=await runApprovedFscProbe({sourceSha,date:'20261221'},{host,workspace,dataRoot,exec:async(exe,args,opts)=>{
  calls++;assert.equal(exe,process.execPath);assert.deepEqual(args.slice(1),['--fsc-probe','20261221']);
  assert.equal(fs.readFileSync(args[0],'utf8'),'fixture');assert.equal(opts.env.ZGMINI_PC_HOME,path.join(dataRoot,'pc-writer'));
  assert.equal(opts.env.FSC_FIXTURE,undefined);assert.equal(opts.timeout,180000);
  return {stdout:JSON.stringify(expected)};
 }});
 assert.equal(calls,1);assert.deepEqual(actual,expected);
});

test('FSC operation dispatch runs real isolated Node child and reads fixture provider file',async t=>{
 const {runOperation}=await import('../controller/operations.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-dispatch-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work'),dataRoot=path.join(root,'data'),approvedRoot=path.join(root,'approved');
 fs.mkdirSync(workspace);fs.mkdirSync(path.join(dataRoot,'pc-writer'),{recursive:true});
 fs.writeFileSync(path.join(dataRoot,'pc-writer','providers.env'),'FSC_FIXTURE=fixture-only');
 const entrypoint='scripts/pc-writer/collect-local.mjs',branch='feat/2535-kr-fear-greed-commercial-data-20261222',files={};
 const code="import fs from 'node:fs';import path from 'node:path';import {parseEnv} from 'node:util';const env=parseEnv(fs.readFileSync(path.join(process.env.ZGMINI_PC_HOME,'providers.env'),'utf8'));if(env.FSC_FIXTURE!=='fixture-only'||process.argv.slice(2).join(' ')!=='--fsc-probe 20261221')throw Error('fixture mismatch');console.log(JSON.stringify({status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false}}));";
 for(const rel of [entrypoint,'scripts/pc-writer/fsc-2535-probe-local.mjs','scripts/pc-writer/fsc-2535-probe.mjs']){
  const target=path.join(approvedRoot,'source',rel),bytes=rel===entrypoint?code:'fixture';fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);files[rel]=hash(bytes);
 }
 const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files});fs.writeFileSync(path.join(approvedRoot,'manifest.json'),raw);
 const host={approvedSources:{[sourceSha]:{root:approvedRoot,branch,entrypoint,manifestSha256:hash(raw)}}};
 const actual=await runOperation({operation:'fsc-2535-isolated-probe',sourceSha,fscDate:'20261221'},{host,workspace,dataRoot,policy:{mutationsEnabled:false}});
 assert.equal(actual.status,'PASS');assert.equal(actual.operationalWrites,0);assert.equal(actual.publicationAllowed,false);
});
