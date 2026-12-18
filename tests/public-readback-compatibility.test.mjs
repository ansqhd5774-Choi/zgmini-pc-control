import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inspectPublicReadback,inspectFixedMarketPublicReadback} from '../controller/public-readback-adapter.mjs';
import {inspectConsumptionR5D1Api} from '../controller/consumption-r5-d1-api-readback-readonly.mjs';
import {compareR54PublicEvidence} from '../controller/market-r54-d1-api-readback-readonly.mjs';
import {tmpdir} from 'node:os';
const date='2026-12-17', calculatedAt=date+'T12:00:00.000Z';
const method='EMPLOYMENT_R54_STORED_4FACTOR_R1',kind='R54_STORED_CALCULATION_EVENT_R1';
function fixture(target){
 const path='controller/specs/public-readback/'+target+'-v1.json';
 const bytes=readFileSync(new URL('../'+path,import.meta.url));
 const approvedSource={path,sourceSha:'a'.repeat(40),specSha256:createHash('sha256').update(bytes).digest('hex')};
 const domain=target==='consumption'?{id:target,status:'READY',score:42,methodologyVersion:'CONSUMPTION_R65',
 historyMode:'STORED_DAILY_R65',observationDate:date,updatedAt:date,missingFactors:[],trend:[{date,value:42}]}:
 {id:target,status:'READY',score:42,asOfDate:date,methodologyVersion:method,indicators:[{},{},{},{}],
 lastCalculationEvent:{kind,methodologyVersion:method,calculatedAt,factorObservationDates:[date,date,date,date]},
 trend:[{label:'2026-01-01',value:30},{label:date,value:42,pointKind:kind,calculatedAt}]};
 const body={status:'SUCCESS',asOfDate:date,updatedAt:calculatedAt,domains:[domain]};
 const row={stored_at:123,body:JSON.stringify(body)};
 const api={httpStatus:200,body:structuredClone(body)};
 const args={request:{...approvedSource,target},approvedSource,readApprovedBlob:async()=>bytes,
 queryFixedCurrent:async()=>row,fetchFixedPublic:async()=>({httpStatus:api.httpStatus,body:JSON.stringify(api.body)})};
 const local={eventVerified:true,asOfDate:date,score:42,methodologyVersion:method,eventCalculatedAt:calculatedAt,trendLastDate:date,currentStoredAt:123};
 return {args,row,api,local};
}
for(const status of ['READY','PARTIAL'])test('consumption shipped spec and legacy '+status,async()=>{
 const x=fixture('consumption');
 const b=JSON.parse(x.row.body);b.domains[0].status=status;
 if(status==='PARTIAL')b.domains[0].missingFactors=['fixture'];
 x.row.body=JSON.stringify(b);x.api.body=structuredClone(b);
 const legacy=await inspectConsumptionR5D1Api(tmpdir(),{queryFixed:async()=>x.row,fetchFixed:async()=>x.api});
 assert.equal(legacy.status,'PASS');assert.equal((await inspectPublicReadback(x.args)).status,'PASS');
});
test('consumption score mismatch detected by both',async()=>{
 const x=fixture('consumption');x.api.body.domains[0].score=43;
 assert.notEqual((await inspectConsumptionR5D1Api(tmpdir(),{queryFixed:async()=>x.row,fetchFixed:async()=>x.api})).status,'PASS');
 assert.equal((await inspectPublicReadback(x.args)).status,'FAIL');
});
test('employment shipped spec and legacy full evidence',async()=>{
 const x=fixture('employment');
 assert.equal(compareR54PublicEvidence(x.local,{current:x.row,day:x.row},x.api).status,'PASS');
 assert.equal((await inspectPublicReadback(x.args)).status,'PASS');
});
test('employment missing day remains legacy failure independently of current comparison',async()=>{
 const x=fixture('employment');
 assert.equal(compareR54PublicEvidence(x.local,{current:x.row,day:null},x.api).status,'PARTIAL');
 assert.equal((await inspectPublicReadback(x.args)).status,'PASS');
});
test('employment score mismatch detected by both',async()=>{
 const x=fixture('employment');x.api.body.domains[0].score=43;
 assert.notEqual(compareR54PublicEvidence(x.local,{current:x.row,day:x.row},x.api).status,'PASS');
 assert.equal((await inspectPublicReadback(x.args)).status,'FAIL');
});
test('fixed composition ignores request-supplied I/O and rejects invalid trusted root',async()=>{
 const x=fixture('consumption');
 x.args.request.queryFixedCurrent=()=>{throw Error('must not run');};
 const r=await inspectFixedMarketPublicReadback({...x.args,dataRoot:'relative'});
 assert.equal(r.code,'D1_READ_UNVERIFIED');
});
