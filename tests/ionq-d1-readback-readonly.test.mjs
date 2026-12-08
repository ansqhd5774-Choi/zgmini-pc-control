import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectIonqRows} from '../controller/ionq-d1-readback-readonly.mjs';
const now=Date.parse('2026-12-08T00:00:00Z');
const periodEnd='2026-09-30';
const points=[{value:0},{value:null},{value:12}];
const parsers={filing:()=>({fields:points,periodEnd}),history:()=>({series:[{points}],anchor:{periodEnd}}),supplemental:()=>({series:[{points}],anchor:{periodEnd}})};
const row={body:'{}',stored_at:now-1};
test('fixed three queries, zero valid, null missing, no writes',async()=>{
 const keys=[];
 const r=await inspectIonqRows(async(sql,params)=>{
 assert.equal(sql,'SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?');
 keys.push(params[0]);return [row];
 },parsers,now);
 assert.deepEqual(keys,['public:company:ionq:filing:v1','public:company:ionq:history:v1','public:company:ionq:supplemental:v1']);
 assert.equal(r.status,'PASS');
 for(const x of r.results){assert.equal(x.totalPoints,3);assert.equal(x.validPoints,2);assert.equal(x.missingPoints,1);assert.equal(x.periodEnd,periodEnd);}
 for(const k of ['providerCalls','d1Writes','sqliteWrites','operationalWrites'])assert.equal(r[k],0);
});
test('missing duplicate and query error remain distinct',async()=>{
 let i=0;const r=await inspectIonqRows(async()=>{switch(i++){case 0:return [];case 1:return [row,row];default:throw Error('private');}},parsers,now);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.deepEqual(r.results.map(x=>x.status),['MISSING','DUPLICATE','QUERY_FAILED']);
 assert.ok(!JSON.stringify(r).includes('private'));
});
test('future timestamp, malformed JSON and rejected contract',async()=>{
 let i=0;const r=await inspectIonqRows(async()=>[[{...row,stored_at:now+1}],[{...row,body:'bad'}],[row]][i++],{...parsers,supplemental:()=>null},now);
 assert.deepEqual(r.results.map(x=>x.status),['INVALID_STORED_AT','INVALID_CONTRACT','INVALID_CONTRACT']);
});
