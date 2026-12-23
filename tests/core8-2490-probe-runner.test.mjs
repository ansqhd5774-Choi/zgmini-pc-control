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
 assert.equal(sourceSha,'fe8fd93d68d30f02e6022afcf61c2e8f75b3017a');
 for(const stale of ['a5bc4c10affd614883acf794e29fcac4350682e4','33c6770f617d5c9ab5c74e71b93f44f3de98298e','e277112957644fe7855ab169ee139213ad7279d0'])assert.throws(()=>validateRequest({...request,sourceSha:stale},policy),/CORE8_PROBE_CONTRACT/);
 assert.deepEqual(validateRequest(request,policy),request);
 assert.throws(()=>validateRequest({...request,sourceSha:'d545a9c6ee4f29d93059d8ac0a372c7b2acd2d3f'},policy),/CORE8_PROBE_CONTRACT/);
 assert.throws(()=>validateRequest({...request,sourceSha:'a'.repeat(40)},policy),/CORE8_PROBE_CONTRACT/);
 assert.throws(()=>validateRequest({...request,sourceBranch:'main'},policy),/CORE8_PROBE_CONTRACT/);
 assert.throws(()=>validateRequest({...request,args:['other']},policy),/REQUEST_FIELDS/);
});
test('Core8 operation dispatch executes actual child in temporary environment',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'core8-dispatch-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const workspace=path.join(root,'work'),dataRoot=path.join(root,'data'),approvedRoot=path.join(root,'approved');
 fs.mkdirSync(workspace);fs.mkdirSync(dataRoot);
 const db=path.join(dataRoot,'pc-writer','storage','core.sqlite');fs.mkdirSync(path.dirname(db),{recursive:true});fs.writeFileSync(db,'fixture');
 const result={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false,sqliteReopened:true,receipts:[{},{},{},{}],series:{a:{},b:{},c:{},d:{}},backtest:fixtureBacktest(),batchSha256:'a'.repeat(64)}};
 const code="import path from 'node:path';if(process.argv[2]!=='--backtest'||process.argv[3]!=="+JSON.stringify(db)+"||process.env.ZGMINI_PC_HOME!==process.env.TEMP||path.basename(process.env.TEMP)!=='core8-temp'||process.env.GITHUB_TOKEN)throw Error('fixture mismatch');console.log("+JSON.stringify(JSON.stringify(result))+");";
 const files={};
 for(const rel of [entrypoint,'scripts/pc-writer/fund-flow-core8-isolated-probe.mjs','scripts/pc-writer/fund-flow-core8-provider.mjs']){
  const target=path.join(approvedRoot,'source',rel),bytes=rel===entrypoint?code:'fixture';fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);files[rel]=hash(bytes);
 }
 const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files});fs.writeFileSync(path.join(approvedRoot,'manifest.json'),raw);
 const host={approvedSources:{[sourceSha]:{root:approvedRoot,branch,entrypoint,manifestSha256:hash(raw)}}};
 assert.deepEqual(await runOperation(request,{host,workspace,dataRoot,policy}),result);
 assert.equal(fs.readFileSync(db,'utf8'),'fixture');
 const other=path.join(root,'other');fs.mkdirSync(other);
 const badRoot=path.join(root,'bad-data');fs.mkdirSync(badRoot);
 fs.symlinkSync(other,path.join(badRoot,'pc-writer'),'junction');
 fs.mkdirSync(path.join(other,'storage'));fs.writeFileSync(path.join(other,'storage','core.sqlite'),'outside');
 const badWorkspace=path.join(root,'bad-work');fs.mkdirSync(badWorkspace);
 await assert.rejects(runOperation(request,{host,workspace:badWorkspace,dataRoot:badRoot,policy}),/CORE8_DB_PATH/);
 assert.equal(fs.readFileSync(path.join(other,'storage','core.sqlite'),'utf8'),'outside');
});

import {core8ChildFailure,core8FailureEvidence} from '../controller/core8-2490-probe-runner.mjs';
test('Core8 legacy errors and sanitized provider evidence',()=>{
 const code='CORE8_PROVIDER_HTTP_400';
 assert.equal(core8ChildFailure({stderr:code}).code,code);
 for(const [i,seriesId] of ['SOFR','SRF','REPO-DVP_OV_LE30-P','REPO-DVP_OV_G30-P'].entries()){
  const evidence={provider:i<2?'NY_FED':'OFR',seriesId,httpStatus:400,providerCalls:i+1};
  const e=core8ChildFailure({stderr:JSON.stringify({...evidence,apiKey:'SECRET',url:'SECRET'})+'\n'+code});
  assert.equal(e.code,code);assert.deepEqual(e.providerFailure,evidence);
  assert.equal(core8FailureEvidence(code,{...evidence,httpStatus:503}),null);
  assert.equal(core8FailureEvidence(code,{...evidence,seriesId:'SECRET'}),null);
 }
 assert.equal(core8ChildFailure({stderr:'SECRET'}).code,'CORE8_CHILD_FAILED');
 assert.equal(core8ChildFailure({killed:true}).code,'CORE8_CHILD_TIMEOUT');
});

import {validBacktest} from '../controller/core8-2490-probe-contract.mjs';
function fixtureBacktest(){
 return {publicationAllowed:false,vintage:'CURRENT_VINTAGE_NOT_PIT',releaseDatesVerified:false,fullCore8BacktestComplete:false,windows:[['COVID','2020-03-01','2020-04-30'],['TIGHTENING','2022-01-01','2022-12-31'],['SVB','2023-03-01','2023-04-30'],['QT_END','2025-12-01','2026-12-22']].map(([id,start,end])=>{
 const evaluations=[];for(let t=Date.parse(start);t<=Date.parse(end);t+=86400000)if(new Date(t).getUTCDay()===3)evaluations.push({asOf:new Date(t).toISOString().slice(0,10),score:null,rows:Object.fromEntries([...Array.from({length:7},(_,i)=>'C'+(i+1)),'C8_SHORT_FUNDING'].map(k=>[k,{data_status:'MISSING',weight_effective:0}]))});
 return {id,start,end,evaluations};
 })};
}
test('Core8 rejects forged windows, future observations and missing weights',()=>{
 assert.equal(validBacktest(fixtureBacktest()),true);
 for(const mutate of [b=>b.windows.pop(),b=>b.windows[0].evaluations.pop(),b=>b.windows[0].evaluations[0].rows.C1.observation_date='2099-01-01',b=>b.windows[0].evaluations[0].rows.C1.weight_effective=1,b=>b.publicationAllowed=true]){
 const b=fixtureBacktest();mutate(b);assert.equal(validBacktest(b),false);
 }
});
