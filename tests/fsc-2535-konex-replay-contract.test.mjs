import test from 'node:test';
import assert from 'node:assert/strict';
import {FSC_KONEX_STAGED_SOURCE,FSC_KONEX_REPLAY_SOURCE,bindFscProbe,executeFscProbe} from '../controller/fsc-2535-probe-contract.mjs';
import {copyApprovedFscSource} from '../controller/fsc-2535-isolated-source.mjs';
const input={sourceSha:FSC_KONEX_REPLAY_SOURCE,date:'20261223'};
test('KONEX replay admits exact SHA and fixed command only',()=>{
 assert.deepEqual(bindFscProbe(input).args,['--konex-replay-readonly']);
 assert.throws(()=>bindFscProbe({...input,sourceSha:'0'.repeat(40)}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>bindFscProbe({...input,history:{}}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>bindFscProbe({...input,command:'other'}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>copyApprovedFscSource({host:{approvedSources:{}},sourceSha:input.sourceSha}),/FSC_SOURCE_NOT_APPROVED/);
});
test('KONEX replay rejects altered publication and write receipts',async()=>{
 const result={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false}};
 assert.deepEqual(await executeFscProbe(input,{runVerifiedSource:async()=>result}),result);
 for(const bad of [{...result,operationalWrites:1},{...result,publicationAllowed:true},{...result,result:{publicationAllowed:true}}]){
  await assert.rejects(executeFscProbe(input,{runVerifiedSource:async()=>bad}),/FSC_PROBE_RESULT_REJECTED/);
 }
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
test('KONEX replay rejects tampered approved manifest before copying source',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'konex-manifest-'));
 try{
  const bytes=Buffer.from('{}');
  fs.writeFileSync(path.join(root,'manifest.json'),bytes);
  const manifestSha256=createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(path.join(root,'manifest.json'),'{"tampered":true}');
  const host={approvedSources:{[input.sourceSha]:{root,branch:'feat/2535-kr-fear-greed-commercial-data-20261222',entrypoint:'scripts/pc-writer/fsc-2535-cli.mjs',manifestSha256}}};
  assert.throws(()=>copyApprovedFscSource({host,workspace:root,sourceSha:input.sourceSha}),/FSC_MANIFEST_DRIFT/);
  assert.equal(fs.existsSync(path.join(root,'fsc-source')),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('staged KONEX replay binds fixed source, date and command',async()=>{
 const staged={sourceSha:FSC_KONEX_STAGED_SOURCE,date:'20261223'};
 assert.deepEqual(bindFscProbe(staged).args,['--konex-staged-replay-readonly']);
 for(const bad of [{...staged,date:'20261222'},{...staged,history:{}},{...staged,path:'other'},{...staged,command:'other'}])assert.throws(()=>bindFscProbe(bad),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>copyApprovedFscSource({host:{approvedSources:{}},sourceSha:staged.sourceSha}),/FSC_SOURCE_NOT_APPROVED/);
 await assert.rejects(executeFscProbe(staged,{runVerifiedSource:async()=>({status:'PASS',operationalWrites:1,publicationAllowed:false,result:{publicationAllowed:false}})}),/FSC_PROBE_RESULT_REJECTED/);
});
