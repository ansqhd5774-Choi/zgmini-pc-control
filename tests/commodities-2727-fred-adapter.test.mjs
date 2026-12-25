import test from 'node:test';
import assert from 'node:assert/strict';
import {executeCommoditiesFred} from '../controller/commodities-2727-fred-adapter.mjs';
import {COMMODITIES_PROBE_SOURCE} from '../controller/commodities-2727-probe-contract.mjs';
const input={sourceSha:COMMODITIES_PROBE_SOURCE};
const url='https://api.stlouisfed.org/fred/series/observations?series_id=DCOILWTICO&api_key=fixture-key';
const options={redirect:'error'};
function runtime(collectFred){
 let calls=0;
 return {base:'fixture',fredApiKey:'fixture-key',originalFetch:async()=>{},collectFred,createQuotaFetch:opts=>{assert.equal(opts.mode,'enforce');return {fetch:async()=>{calls++;return {ok:true}}}},calls:()=>calls};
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
