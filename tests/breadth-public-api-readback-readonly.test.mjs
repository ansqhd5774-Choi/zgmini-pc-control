import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectBreadthPublicReadback} from '../controller/breadth-public-api-readback-readonly.mjs';
const body=()=>({status:'SUCCESS',asOfDate:'2026-12-28',domains:[{id:'breadth',status:'READY',asOfDate:'2026-12-28',observationDate:'2026-12-24',score:69.86,indicators:Array.from({length:4},()=>({observationDate:'2026-12-24'}))}]});
test('breadth public fixed GET and distinct dates',async()=>{
 const a=await inspectBreadthPublicReadback({fetcher:async(url,opts)=>{assert.equal(url,'https://zgmini.kr/api/market-score');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return new Response(JSON.stringify(body()));}});
 assert.equal(a.status,'PASS');assert.equal(a.asOfDate,'2026-12-28');assert.equal(a.breadth.observationDate,'2026-12-24');assert.match(a.bodyHash,/^[a-f0-9]{64}$/);
});
test('invalid date fails closed',async()=>{const b=body();b.asOfDate='2026-02-30';const a=await inspectBreadthPublicReadback({fetcher:async()=>new Response(JSON.stringify(b))});assert.equal(a.status,'STATE_UNKNOWN');assert.equal(a.asOfDate,null);});
test('HTTP error fails closed',async()=>{const a=await inspectBreadthPublicReadback({fetcher:async()=>new Response('error',{status:503})});assert.equal(a.status,'STATE_UNKNOWN');assert.equal(a.httpStatus,503);});
test('oversize stream fails closed',async()=>{const a=await inspectBreadthPublicReadback({fetcher:async()=>new Response('x'.repeat(2000001))});assert.equal(a.status,'STATE_UNKNOWN');assert.equal(a.bodyHash,null);});
