import test from 'node:test';
import assert from 'node:assert/strict';
import {compareConsumptionD1Api} from '../controller/consumption-r5-d1-api-comparator.mjs';
const payload=(status='PARTIAL',missingFactors=['employment','payroll'])=>({
 status:'SUCCESS',asOfDate:'2026-12-07',
 domains:[{id:'consumption',status,observationDate:'2026-10-01',missingFactors}]
});
const run=(d1,api=d1,httpStatus=200)=>compareConsumptionD1Api({
 d1Row:{body:JSON.stringify(d1),stored_at:1796700000000},
 apiResponse:{body:api,httpStatus}
});
test('identical D1 current and API consumption PARTIAL passes as readback only',()=>{
 const result=run(payload());
 assert.equal(result.status,'PASS');
 assert.equal(result.consumptionStatus,'PARTIAL');
 assert.deepEqual(result.missingFactors,['employment','payroll']);
 assert.equal(result.operationalWrites,0);
});
test('a newer API snapshot must not be silently treated as matching',()=>{
 const d1=payload(),api=payload();
 api.asOfDate='2026-12-08';
 assert.equal(run(d1,api).code,'CONSUMPTION_D1_API_SEMANTIC_MISMATCH');
});
test('API errors never pass',()=>{
 assert.equal(run(payload(),payload(),503).status,'STATE_UNKNOWN');
});
test('missing current D1 row never passes',()=>{
 const result=compareConsumptionD1Api({
  d1Row:null,apiResponse:{httpStatus:200,body:payload()}
 });
 assert.equal(result.code,'CONSUMPTION_D1_CURRENT_MISSING');
});
test('unrecognized domain or missingFactors must not pass',()=>{
 const bad=payload();bad.domains[0].id='employment';
 assert.equal(run(bad).status,'STATE_UNKNOWN');
 const bad2=payload();bad2.domains[0].missingFactors=[42];
 assert.equal(run(bad2).status,'STATE_UNKNOWN');
});
test('same consumption with public overlay is semantically equivalent',()=>{
 const d1=payload(),api=payload();api.updatedAt='2026-12-08T00:00:00Z';
 const result=run(d1,api);
 assert.equal(result.code,'CONSUMPTION_D1_API_CURRENT_MATCHED');
 assert.equal(result.bodySha256Matched,false);
});

import {projectTechnicalEvidence} from '../controller/core-source-context.mjs';
import {projectTechnicalEvidence as independentProjection} from '../tools/independent-cas-projection.mjs';
const daily=()=>{const p=payload('READY',[]);Object.assign(p.domains[0],{
 score:39.83877118644068,methodologyVersion:'CONSUMPTION_R65',
 historyMode:'STORED_DAILY_R65',updatedAt:p.asOfDate,
 trend:[{date:'2026-12-06',value:39.7},{date:p.asOfDate,value:39.83877118644068}]
 });return p;};
test('published daily evidence survives both technical return projections',()=>{
 const result=run(daily()),e=result.publicConsumptionEvidence;
 assert.equal(result.status,'PASS');
 assert.equal(e.dailyHistoryVerified,true);
 assert.equal(e.dailyPointCount,2);
 assert.equal(e.lastPointScore,39.83877118644068);
 for(const project of [projectTechnicalEvidence,independentProjection]){
  assert.deepEqual(project(result).value.publicConsumptionEvidence,e);
 }
});
test('score or earlier daily point mismatch fails even with same dates',()=>{
 const a=daily(),b=daily();b.domains[0].score=40;
 assert.equal(run(a,b).code,'CONSUMPTION_D1_API_SEMANTIC_MISMATCH');
 const c=daily();c.domains[0].trend[0].value=38;
 assert.equal(run(a,c).code,'CONSUMPTION_D1_API_SEMANTIC_MISMATCH');
});
test('matched legacy or invalid trend never proves daily history',()=>{
 assert.equal(run(payload()).publicConsumptionEvidence.dailyHistoryVerified,false);
 const a=daily();a.domains[0].trend[0].date=a.asOfDate;
 assert.equal(run(a).publicConsumptionEvidence.dailyHistoryVerified,false);
});
test('public evidence projection excludes raw secrets and out of range score',()=>{
 for(const project of [projectTechnicalEvidence,independentProjection]){
 const e=project({publicConsumptionEvidence:{publishedScore:101,historyMode:'PRIVATE',secret:'hidden'}});
 assert.equal(e.returnContract.status,'INCOMPLETE');
 assert.deepEqual(e.value.publicConsumptionEvidence,{});
 }
});
