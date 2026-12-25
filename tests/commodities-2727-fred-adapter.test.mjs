import test from 'node:test';
import assert from 'node:assert/strict';
import {executeCommoditiesFred,commoditiesPartition} from '../controller/commodities-2727-fred-adapter.mjs';
import {COMMODITIES_PROBE_SOURCE} from '../controller/commodities-2727-probe-contract.mjs';
const input={sourceSha:COMMODITIES_PROBE_SOURCE};
const url='https://api.stlouisfed.org/fred/series/observations?series_id=DCOILWTICO&api_key=fixture-key';
const options={redirect:'error'};
function runtime(collectFred){
 let calls=0;
 return {partition:0,base:'fixture',fredApiKey:'fixture-key',originalFetch:async()=>{},collectFred,createQuotaFetch:opts=>{assert.equal(opts.mode,'enforce');return {fetch:async()=>{calls++;return {ok:true}}}},calls:()=>calls};
}
test('2727 rejects non-FRED destinations before quota calls',async()=>{
 const r=runtime(async({quotaFetch})=>quotaFetch(url.replace('api.stlouisfed.org','example.invalid'),options));
 await assert.rejects(executeCommoditiesFred(input,r),/COMMODITIES_FRED_SCOPE/);assert.equal(r.calls(),0);
});
test('2727 rejects duplicate FRED series requests',async()=>{
 const r=runtime(async({quotaFetch})=>{await quotaFetch(url,options);await quotaFetch(url,options)});
 await assert.rejects(executeCommoditiesFred(input,r),/COMMODITIES_FRED_SCOPE/);assert.equal(r.calls(),1);
});
test('2727 rejects wrong credential before quota calls',async()=>{
 const r=runtime(async({quotaFetch})=>quotaFetch(url.replace('fixture-key','other'),options));
 await assert.rejects(executeCommoditiesFred(input,r),/COMMODITIES_FRED_SCOPE/);assert.equal(r.calls(),0);
});

test('2727 fixed partitions cover exactly the 23 approved IDs',()=>{
 const expected='DCOILWTICO DCOILBRENTEU DHHNGSP PCOALAUUSDM PCOPPUSDM PALUMUSDM PIORECRUSDM PZINCUSDM PNICKUSDM PTINUSDM PLEADUSDM PWHEAMTUSDM PMAIZMTUSDM PSOYBUSDM PRICENPQUSDM PBEEFUSDM PPORKUSDM PPOULTUSDM PSUGAISAUSDM PCOFFOTMUSDM WPU081 PCOTTINDUSDM PRUBBUSDM'.split(' ');
 const groups=Array.from({length:12},(_,i)=>commoditiesPartition(i));
 assert.deepEqual(groups.map(g=>g.length),[2,2,2,2,2,2,2,2,2,2,2,1]);
 assert.deepEqual(groups.flat(),expected);
 assert.equal(new Set(groups.flat()).size,23);
 for(const i of [-1,13,0.5,'0',undefined])assert.throws(()=>commoditiesPartition(i),/COMMODITIES_PARTITION/);
});
test('2727 rejects a valid ID outside the selected partition',async()=>{
 const r=runtime(async({quotaFetch})=>quotaFetch(url.replace('DCOILWTICO','DHHNGSP'),options));
 await assert.rejects(executeCommoditiesFred(input,r),/COMMODITIES_FRED_SCOPE/);assert.equal(r.calls(),0);
});
test('2727 returns only selected coverage and passes exact subset',async()=>{
 const r=runtime(async({seriesIds,quotaFetch})=>{
  assert.deepEqual(seriesIds,commoditiesPartition(11));
  await quotaFetch(url.replace('DCOILWTICO',seriesIds[0]),options);
  return {coverage:Object.fromEntries(seriesIds.map(id=>[id,{validCount:36,firstDate:'2023-01-01',lastDate:'2026-11-01',observedLatest:'2026-11-01',httpStatus:200,recentWithin90Days:true,windowReady:true,status:'COLLECTED'}]))};
 });
 const result=await executeCommoditiesFred(input,{...r,partition:11,asOf:'2026-12-25'});
 assert.equal(result.partition,11);assert.deepEqual(Object.keys(result.coverage),['PRUBBUSDM']);assert.equal(result.providerAttempts,1);assert.equal(result.verifiedFreshCount,1);assert.equal(result.publicationAllowed,false);
});

test('2727 #8676 observed coverage produces explicit Engine result without live network',async()=>{
 for(const incomplete of [false,true]){
  const r=runtime(async({seriesIds,quotaFetch})=>{
   const coverage={};
   for(const [i,id] of seriesIds.entries()){
    await quotaFetch(url.replace('DCOILWTICO',id),options);
    coverage[id]={validCount:[1242,1258][i],firstDate:'2022-01-03',lastDate:'2026-12-22',observedLatest:'2026-12-22',httpStatus:incomplete&&i===1?503:200,recentWithin90Days:true,windowReady:true,stale_flag:false,status:'COLLECTED'};
   }
   return {coverage};
  });
  const result=await executeCommoditiesFred(input,{...r,asOf:'2026-12-25'});
  assert.equal(result.status,incomplete?'FAIL':'PASS');
  assert.equal(result.code,incomplete?'COMMODITIES_FRED_PARTITION_INCOMPLETE':'COMMODITIES_FRED_PARTITION_VERIFIED');
  assert.equal(result.providerAttempts,2);
  assert.equal(result.publicationAllowed,false);
 }
});

test('2727 retry partition restricts requests and redacts exceptions',async()=>{
 const ids=['PPOULTUSDM','PCOTTINDUSDM'];
 assert.deepEqual(commoditiesPartition(12),ids);
 const called=[];
 const r=runtime(async({seriesIds,quotaFetch})=>{
  assert.deepEqual(seriesIds,ids);
  await assert.rejects(quotaFetch(url,options),/COMMODITIES_FRED_SCOPE/);
  const coverage={};
  for(const id of seriesIds){
   try{await quotaFetch(url.replace('DCOILWTICO',id),options);}catch{}
   coverage[id]={validCount:0,firstDate:null,lastDate:null,observedLatest:null,httpStatus:null,recentWithin90Days:false,windowReady:false,stale_flag:true,status:'FAILED_PRESERVE_EXISTING'};
  }
  return {coverage};
 });
 const result=await executeCommoditiesFred(input,{...r,partition:12,createQuotaFetch:()=>({fetch:async u=>{
  const id=new URL(u).searchParams.get('series_id');called.push(id);
  const e=new Error('secret fixture-key '+u);e.name=id===ids[0]?'TimeoutError':'private-error-name';throw e;
 }})});
 assert.deepEqual(called,ids);
 assert.equal(result.status,'FAIL');
 assert.equal(result.providerAttempts,2);
 assert.equal(result.coverage[ids[0]].requestError,'TimeoutError');
 assert.equal(result.coverage[ids[1]].requestError,'REQUEST_ERROR');
 assert.doesNotMatch(JSON.stringify(result),/secret|fixture-key|private-error-name|https:/);
 assert.equal(result.publicationAllowed,false);
});
