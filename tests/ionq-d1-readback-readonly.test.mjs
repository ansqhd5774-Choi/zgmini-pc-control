import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectIonqRows,approvedIonqNative} from '../controller/ionq-d1-readback-readonly.mjs';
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

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
test('Native manifest binds all six fixed modules and rejects drift or absent parser',()=>{
 const tmp=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'ionq-native-')));
 try{
 const data=path.join(tmp,'data'),source='a'.repeat(40),requestId='12345678-1234-4234-8234-123456789abc';
 const root=path.join(tmp,'projects','core-releases',source);
 const journal=path.join(data,'pc-writer','writer-b-install-once',requestId);
 fs.mkdirSync(journal,{recursive:true});
 const paths=['lib/ionq-filing-public.mjs','lib/ionq-financial-history-public.mjs','lib/ionq-supplemental-public.mjs','scripts/pc-writer/d1.mjs','scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs'];
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const files=paths.map(p=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,p);return {path:p,sha256:hash(p)};});
 const bytes=JSON.stringify({schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',source,root,files});
 fs.writeFileSync(path.join(journal,'core-runtime.json'),bytes);
 const cfg={coreRelease:{source,requestId,manifestSha256:hash(bytes)}};
 const approved=approvedIonqNative(data,cfg);assert.equal(approved.sourceSha,source);
 assert.throws(()=>approvedIonqNative(data,{coreRelease:{...cfg.coreRelease,manifestSha256:'b'.repeat(64)}}),/IONQ_NATIVE_MANIFEST_HASH_MISMATCH/);
 fs.writeFileSync(path.join(root,paths[2]),'drift');
 assert.throws(()=>approved.verify(),/IONQ_NATIVE_FILE_HASH_MISMATCH/);
 fs.unlinkSync(path.join(root,paths[2]));
 assert.throws(()=>approvedIonqNative(data,cfg),/IONQ_NATIVE_FILE_UNVERIFIED/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
