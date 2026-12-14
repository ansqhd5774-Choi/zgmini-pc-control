import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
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

test('readback sends exactly two fixed parameterized SELECTs and no mutations',async()=>{
 const seen=[];
 const result=await inspectSecDirectoryRows({
  query:async(sql,params)=>{seen.push({sql,params});return query(sql,params);},
  parseIonq,parseDirectory,now
 });
 assert.equal(result.status,'PASS');
 assert.deepEqual(seen,[
  {sql:'SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?',params:[SEC_IONQ_KEY]},
  {sql:'SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?',params:[SEC_DIRECTORY_KEY]}
 ]);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 assert.equal(result.operationalWrites,0);
});
test('one missing key does not prevent readback of the other key',async()=>{
 const seen=[];
 const result=await inspectSecDirectoryRows({
  query:async(sql,params)=>{seen.push(params[0]);return params[0]===SEC_IONQ_KEY?[]:query(sql,params);},
  parseIonq,parseDirectory,now
 });
 assert.deepEqual(seen,[SEC_IONQ_KEY,SEC_DIRECTORY_KEY]);
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.deepEqual(result.results.map(x=>x.status),['MISSING','VALID']);
});
test('malformed stored body does not disclose raw content or block second key',async()=>{
 const secret='private-raw-sec-body';
 const result=await inspectSecDirectoryRows({
  query:async(sql,params)=>params[0]===SEC_IONQ_KEY?[{body:secret,stored_at:Date.parse('2026-12-12T12:00:00Z')}]:query(sql,params),
  parseIonq,parseDirectory,now
 });
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.deepEqual(result.results.map(x=>x.status),['INVALID_CONTRACT','VALID']);
 assert.ok(!JSON.stringify(result).includes(secret));
});

test('malformed query result is isolated without preventing second key readback',async()=>{
 const seen=[];
 const r=await inspectSecDirectoryRows({
  query:async(sql,params)=>{seen.push(params[0]);return params[0]===SEC_IONQ_KEY?{results:[]}:query(sql,params);},
  parseIonq,parseDirectory,now
 });
 assert.deepEqual(seen,[SEC_IONQ_KEY,SEC_DIRECTORY_KEY]);
 assert.deepEqual(r.results.map(x=>x.status),['QUERY_FAILED','VALID']);
 assert.equal(r.status,'STATE_UNKNOWN');
});
test('parser exception is isolated and never discloses its message',async()=>{
 const secret='sensitive-parser-error-2292';
 const r=await inspectSecDirectoryRows({
  query,parseIonq:()=>{throw Error(secret)},parseDirectory,now
 });
 assert.deepEqual(r.results.map(x=>x.status),['INVALID_CONTRACT','VALID']);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.ok(!JSON.stringify(r).includes(secret));
});
test('storedAt is required to be a valid integer timestamp',async()=>{
 const r=await inspectSecDirectoryRows({
  query:async(sql,[key])=>[{body:JSON.stringify(docs[key]),stored_at:'not-a-timestamp'}],
  parseIonq,parseDirectory,now
 });
 assert.deepEqual(r.results.map(x=>x.status),['INVALID_STORED_AT','INVALID_STORED_AT']);
 assert.equal(r.status,'STATE_UNKNOWN');
});

test('D1 readback returns body SHA and matches exact verified local ledger metadata',async()=>{
 const storedAt=Date.parse('2026-12-12T12:00:00Z');
 const bodies=Object.fromEntries(Object.entries(docs).map(([key,value])=>[key,JSON.stringify(value)]));
 const sha=value=>createHash('sha256').update(value,'utf8').digest('hex');
 const localLedgers={
  ionqSubmissions:{state:'READY',key:SEC_IONQ_KEY,status:'VERIFIED',sourceSha256:'a'.repeat(64),ledgerSha256:'b'.repeat(64),bodySha256:sha(bodies[SEC_IONQ_KEY]),storedAt},
  companyDirectory:{state:'READY',key:SEC_DIRECTORY_KEY,status:'VERIFIED',sourceSha256:'c'.repeat(64),ledgerSha256:'d'.repeat(64),bodySha256:sha(bodies[SEC_DIRECTORY_KEY]),storedAt}
 };
 const result=await inspectSecDirectoryRows({
  query:async(_sql,[key])=>[{body:bodies[key],stored_at:storedAt}],
  parseIonq,parseDirectory,localLedgers,now
 });
 assert.equal(result.status,'PASS');
 assert.deepEqual(result.results.map(x=>x.ledgerParity),['MATCHED','MATCHED']);
 assert.deepEqual(result.results.map(x=>x.storedAt),[storedAt,storedAt]);
 assert.deepEqual(result.results.map(x=>x.bodySha256),[sha(bodies[SEC_IONQ_KEY]),sha(bodies[SEC_DIRECTORY_KEY])]);
 assert.deepEqual(result.results.map(x=>x.ledgerSourceSha256),['a'.repeat(64),'c'.repeat(64)]);
 assert.ok(!JSON.stringify(result).includes('SAMPLE'));
});
test('D1 readback does not promote missing or stale ledger to verified parity',async()=>{
 const storedAt=Date.parse('2026-12-12T12:00:00Z');
 const localLedgers={
  ionqSubmissions:{state:'READY',key:SEC_IONQ_KEY,status:'VERIFIED',bodySha256:'f'.repeat(64),storedAt:storedAt-1},
  companyDirectory:{state:'NOT_FOUND'}
 };
 const result=await inspectSecDirectoryRows({query,parseIonq,parseDirectory,localLedgers,now});
 assert.deepEqual(result.results.map(x=>x.ledgerParity),['MISMATCHED','NOT_FOUND']);
 assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);
});
