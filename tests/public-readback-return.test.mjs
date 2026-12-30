import test from'node:test';import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{comparePublicReadback}from'../controller/public-readback-engine.mjs';
import{projectTechnicalEvidence,normalizeTechnicalEnvelope}from'../controller/core-source-context.mjs';
import{publicPcReportProjection}from'../controller/common.mjs';
import{validateRequest}from'../controller/common.mjs';
import{executeJob}from'../controller/engine.mjs';
import{projectTechnicalEvidence as independentProjection}from'../tools/independent-cas-projection.mjs';
import fs from'node:fs';import os from'node:os';import path from'node:path';
const date='2026-12-21',time=date+'T12:00:00.000Z';
function result(target='consumption',fields){
 const spec={schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target,fields:fields??['score','asOfDate','methodologyVersion','trend'].map(id=>({id,operator:id==='trend'?'ordered-series-digest':'equal',required:true}))};
 const specBytes=Buffer.from(JSON.stringify(spec)),domain=target==='consumption'?{id:target,score:0,status:'READY',methodologyVersion:'CONSUMPTION_R65',trend:[{date,value:0}]}:{id:target,score:0,status:'READY',methodologyVersion:'EMPLOYMENT_R54_STORED_4FACTOR_R1',lastCalculationEvent:{calculatedAt:time},trend:[{label:date,value:0,pointKind:'R54_STORED_CALCULATION_EVENT_R1',calculatedAt:time}]};
 const body=JSON.stringify({status:'SUCCESS',asOfDate:date,domains:[domain]});
 return comparePublicReadback({specBytes,expectedSha256:createHash('sha256').update(specBytes).digest('hex'),d1Row:{body,stored_at:123},apiResponse:{httpStatus:200,body}});
}
for(const target of['consumption','employment'])test('complete '+target+' public values survive repeated projection and the actual public report boundary',()=>{
 const raw=result(target);assert.equal(raw.status,'PASS');
 const first=projectTechnicalEvidence(raw);assert.equal(first.returnContract.status,'COMPLETE');assert.deepEqual(first.value,raw);
 const next=normalizeTechnicalEnvelope(first);assert.deepEqual(next.value,raw);assert.equal(next.returnContract.status,'COMPLETE');
 const nested=projectTechnicalEvidence({result:raw});assert.deepEqual(nested.value.result,raw);
 const report=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'pc-6565-return-test-01',operation:'public-market-spec-readback-readonly',status:raw.status,code:raw.code,result:raw});
 assert.equal(report.returnContract.status,'COMPLETE');assert.equal(report.result.target,target);assert.equal(report.result.fields.find(f=>f.id==='score').d1.value,0);assert.equal(report.result.fields.find(f=>f.id==='asOfDate').api.value,date);
 assert.equal(report.result.fields.find(f=>f.id==='trend').d1.value.count,1);assert.match(report.result.fields.find(f=>f.id==='trend').d1.value.sha256,/^[a-f0-9]{64}$/);
});
test('optional absence remains PARTIAL with an exact returned missing verdict',()=>{
 const raw=result('consumption',[{id:'score',operator:'equal',required:true},{id:'historyMode',operator:'equal',required:false}]);assert.equal(raw.status,'PARTIAL');
 const p=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'pc-6565-return-test-02',operation:'public-market-spec-readback-readonly',status:raw.status,code:raw.code,result:raw});
 assert.equal(p.status,'PARTIAL');assert.equal(p.returnContract.status,'COMPLETE');assert.equal(p.result.fields[1].status,'MISSING');
});
test('a mismatch keeps both approved values and cannot be forged into MATCH or PASS',()=>{
 const raw=result();raw.fields[0].api.value=1;raw.fields[0].status='MISMATCH';raw.status='FAIL';raw.code='PUBLIC_FIELDS_NOT_MATCHED';
 assert.deepEqual(projectTechnicalEvidence(raw).value,raw);
 for(const mutate of[v=>v.status='PASS',v=>v.fields[0].status='MATCH',v=>v.code='PUBLIC_FIELDS_MATCHED']){const x=structuredClone(raw);mutate(x);assert.equal(projectTechnicalEvidence(x).returnContract.status,'INCOMPLETE');}
});
test('unknown fields, raw data, secret-shaped values and malformed digest metadata are rejected',()=>{
 for(const mutate of[v=>v.rawConfig='PRIVATE_CANARY',v=>v.fields[0].id='privateToken',v=>v.fields[0].d1.value='PRIVATE_CANARY',v=>v.fields.push(v.fields[0]),v=>v.fields[3].d1.value.raw='PRIVATE_CANARY',v=>v.fields[3].d1.value.count=371,v=>v.fields[3].d1.value.firstDate='2026-02-31',v=>v.target='privateTarget',v=>v.providerCalls=1]){
  const x=result();mutate(x);const p=projectTechnicalEvidence(x);assert.equal(p.returnContract.status,'INCOMPLETE');assert.ok(!JSON.stringify(p.value).includes('PRIVATE_CANARY'));
 }
});
test('public result handling does not expose generic values or private containers',()=>{
 const generic=projectTechnicalEvidence({status:'PASS',value:'PRIVATE_CANARY'});assert.ok(!JSON.stringify(generic.value).includes('PRIVATE_CANARY'));
 const nested=projectTechnicalEvidence({rawConfig:result()});assert.ok(!Object.hasOwn(nested.value,'rawConfig'));
 assert.equal(independentProjection(result()).returnContract.status,'INCOMPLETE');
});

test('a stored PARTIAL readback is returned without repeating Worker or external reads',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-readback-return-'));
 try{
  const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url)));
  const raw=result('consumption',[{id:'score',operator:'equal',required:true},{id:'historyMode',operator:'equal',required:false}]);
  const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-6565-partial-reuse-test',chatId:'chat-6565-return',operation:'public-market-spec-readback-readonly',sourceRepository:policy.sourceRepository,sourceBranch:'main',sourceSha:'a'.repeat(40),readbackTarget:'consumption',readbackSpecPath:'specs/data/public-readback/consumption-v1.json',readbackSpecSha256:raw.specSha256};
  fs.mkdirSync(path.join(root,'ledger'));
  const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,operation:request.operation,status:raw.status,code:raw.code,result:raw,actualExecutionSha:'b'.repeat(40),operationalWrites:0,providerCalls:0,d1Writes:0};
  fs.writeFileSync(path.join(root,'ledger',request.requestId+'.json'),JSON.stringify({payloadSha:createHash('sha256').update(JSON.stringify(validateRequest(request,policy))).digest('hex'),report}));
  const out=await executeJob(request,{root,policy,host:{dataRoot:path.join(root,'data'),controllerSourceSha:'b'.repeat(40)},seat:1,runId:'6565',queryTask:()=>{throw Error('MUST_NOT_READ');}});
  assert.equal(out.report.status,'PARTIAL');assert.equal(out.report.reuseCode,'DUPLICATE_REUSED_NO_EXECUTION');
  const projected=publicPcReportProjection(out.report);assert.deepEqual(projected.result,raw);assert.equal(projected.returnContract.status,'COMPLETE');
  assert.equal(fs.existsSync(path.join(out.workspace,'input.json')),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('rates bounded digest survives public return boundary',()=>{
 const fields=['score','modelVersion','trend','week','year'].map(id=>({id,operator:id==='trend'?'ordered-series-digest':'equal',required:id!=='year'}));
 const specBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target:'rates',fields}));
 const domain={id:'rates',status:'READY',modelVersion:'RATE_R3',score:13.03779752471656,scoreComparisons:{week:-0.4,year:null},trend:Array.from({length:520},(_,i)=>({label:new Date(Date.parse(date)-(520-i)*86400000).toISOString().slice(0,10),value:13,privateToken:'PRIVATE_CANARY'}))};
 const body=JSON.stringify({status:'SUCCESS',asOfDate:date,domains:[domain]});
 const raw=comparePublicReadback({specBytes,expectedSha256:createHash('sha256').update(specBytes).digest('hex'),d1Row:{body,stored_at:123},apiResponse:{httpStatus:200,body}});
 assert.equal(raw.status,'PARTIAL');assert.equal(raw.fields[2].d1.value.count,520);
 assert.deepEqual(projectTechnicalEvidence(raw).value,raw);
 const report=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'pc-2028-rates-return-test',operation:'public-market-spec-readback-readonly',status:raw.status,code:raw.code,result:raw});
 assert.equal(report.returnContract.status,'COMPLETE');assert.deepEqual(report.result,raw);
 assert.ok(!JSON.stringify(report).includes('PRIVATE_CANARY'));
 for(const mutate of [v=>v.fields[2].d1.value.count=521,v=>v.fields[2].d1.value.raw='PRIVATE_CANARY',v=>v.fields[3].d1.value=-101]){
 const x=structuredClone(raw);mutate(x);assert.equal(projectTechnicalEvidence(x).returnContract.status,'INCOMPLETE');
 }
});
