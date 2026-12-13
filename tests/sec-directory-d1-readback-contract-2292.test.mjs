import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectSecDirectoryRows,SEC_IONQ_KEY,SEC_DIRECTORY_KEY} from '../controller/sec-directory-d1-readback-contract.mjs';
const now=Date.parse('2026-12-13T10:00:00Z');
const day='2026-12-12';
const docs={
 [SEC_IONQ_KEY]:{asOf:day,filings:[{accession:'sample'}]},
 [SEC_DIRECTORY_KEY]:{asOf:day,entries:[{ticker:'SAMPLE'}]}
};
const parseIonq=b=>Array.isArray(b?.filings)?b:null;
const parseDirectory=b=>Array.isArray(b?.entries)?b:null;
const query=async(_sql,[key])=>[{body:JSON.stringify(docs[key]),stored_at:Date.parse('2026-12-12T12:00:00Z')}];
test('fixed two-key readback passes without returning body',async()=>{
 const r=await inspectSecDirectoryRows({query,parseIonq,parseDirectory,now});
 assert.equal(r.status,'PASS');assert.equal(r.keysChecked,2);
 assert.deepEqual(r.results.map(x=>x.status),['VALID','VALID']);
 assert.equal(r.providerCalls,0);assert.equal(r.d1Writes,0);assert.equal(r.operationalWrites,0);
 assert.ok(!JSON.stringify(r).includes('SAMPLE'));
});
test('missing directory fails closed',async()=>{
 const r=await inspectSecDirectoryRows({query:async(sql,[key])=>key===SEC_DIRECTORY_KEY?[]:query(sql,[key]),parseIonq,parseDirectory,now});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.results[1].status,'MISSING');
});
test('duplicate row fails closed',async()=>{
 const r=await inspectSecDirectoryRows({query:async(sql,params)=>[...(await query(sql,params)),...(await query(sql,params))],parseIonq,parseDirectory,now});
 assert.equal(r.status,'STATE_UNKNOWN');assert.deepEqual(r.results.map(x=>x.status),['DUPLICATE','DUPLICATE']);
});
test('invalid date and malformed body never leak raw content',async()=>{
 const r=await inspectSecDirectoryRows({query:async()=>[{body:'secret-not-json',stored_at:now+1}],parseIonq,parseDirectory,now});
 assert.equal(r.status,'STATE_UNKNOWN');assert.ok(!JSON.stringify(r).includes('secret'));
});
test('future asOf relative to storedAt is rejected',async()=>{
 const r=await inspectSecDirectoryRows({query:async(sql,[key])=>[{body:JSON.stringify({...docs[key],asOf:'2026-12-13'}),stored_at:Date.parse('2026-12-12T12:00:00Z')}],parseIonq,parseDirectory,now});
 assert.deepEqual(r.results.map(x=>x.status),['INVALID_CONTRACT','INVALID_CONTRACT']);
});
test('query errors are isolated and fail closed',async()=>{
 const r=await inspectSecDirectoryRows({query:async()=>{throw Error('secret')},parseIonq,parseDirectory,now});
 assert.deepEqual(r.results.map(x=>x.status),['QUERY_FAILED','QUERY_FAILED']);assert.ok(!JSON.stringify(r).includes('secret'));
});

test('empty directory is valid because legacy IONQ is excluded',async()=>{
 const r=await inspectSecDirectoryRows({query:async(sql,[key])=>[{body:JSON.stringify(key===SEC_DIRECTORY_KEY?{asOf:day,entries:[]}:docs[key]),stored_at:Date.parse('2026-12-12T12:00:00Z')}],parseIonq,parseDirectory,now});
 assert.equal(r.status,'PASS');assert.equal(r.results[1].entryCount,0);
});
test('invalid parser rejects without exposing body',async()=>{
 const r=await inspectSecDirectoryRows({query,parseIonq:()=>null,parseDirectory,now});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.results[0].status,'INVALID_CONTRACT');
});
test('oversized body is rejected before JSON parsing',async()=>{
 const r=await inspectSecDirectoryRows({query:async()=>[{body:'X'.repeat(2000001),stored_at:Date.parse('2026-12-12T12:00:00Z')}],parseIonq,parseDirectory,now});
 assert.equal(r.status,'STATE_UNKNOWN');assert.deepEqual(r.results.map(x=>x.status),['INVALID_BODY','INVALID_BODY']);
});
