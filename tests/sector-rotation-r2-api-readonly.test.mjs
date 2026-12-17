import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyRotationPublicApi} from '../controller/sector-rotation-r2-api-readonly.mjs';
const history=Array.from({length:713},(_,i)=>({date:new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10),score:60,status:'READY'}));
const body={version:'SECTOR-ROTATION-R2-ACTIVITY-7-85-15',status:'READY',observationDate:history.at(-1).date,score:60,history};
test('fixed GET returns bounded PASS evidence',async()=>{
 const r=await verifyRotationPublicApi({fetchFixed:async(url,opts)=>{assert.equal(url,'https://zgmini.kr/api/sector-rotation');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return Response.json(body)}});
 assert.equal(r.status,'PASS');assert.equal(r.historyPoints,713);assert.equal(r.operationalWrites,0);assert.equal(r.d1Writes,0);assert.equal(r.history,undefined);
});
test('reject HTTP, invalid JSON, oversized body, bad version and duplicate dates',async()=>{
 for(const [response,code] of [[new Response('',{status:503}),'ROTATION_API_HTTP_UNAVAILABLE'],[new Response('bad'),'ROTATION_API_JSON_FAILED'],[new Response('x'.repeat(1000001)),'ROTATION_API_BODY_LIMIT_OR_MISSING'],[Response.json({...body,version:'R1'}),'ROTATION_API_CONTRACT_INVALID'],[Response.json({...body,history:[history[0],...history.slice(0,-1)]}),'ROTATION_API_CONTRACT_INVALID']]){
 const r=await verifyRotationPublicApi({fetchFixed:async()=>response});assert.equal(r.code,code);assert.notEqual(r.status,'PASS');
 }
});
test('network failure returns diagnostic without leaking exception',async()=>{
 const r=await verifyRotationPublicApi({fetchFixed:async()=>{throw Error('private details')}});assert.equal(r.code,'ROTATION_API_FETCH_FAILED');assert.equal(JSON.stringify(r).includes('private details'),false);
});
