import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectIonqRows,approvedIonqNative,inspectIonqD1Readback} from '../controller/ionq-d1-readback-readonly.mjs';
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

import {execFileSync} from 'node:child_process';
test('independent reader uses manifest parsers and approved legacy client, not native client',async()=>{
 const tmp=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'ionq-split-')));
 try{
 const data=path.join(tmp,'data'),source='a'.repeat(40),requestId='12345678-1234-4234-8234-123456789abc';
 const native=path.join(tmp,'projects','core-releases',source),legacy=path.join(tmp,'projects','zgmini-earnings-history-pc-release');
 const journal=path.join(data,'pc-writer','writer-b-install-once',requestId);
 fs.mkdirSync(journal,{recursive:true});fs.mkdirSync(legacy,{recursive:true});
 const put=(root,p,s)=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s);};
 const clientPaths=['scripts/pc-writer/d1.mjs','scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs'];
 const parserPaths=['lib/ionq-filing-public.mjs','lib/ionq-financial-history-public.mjs','lib/ionq-supplemental-public.mjs'];
 const parserNames=['parseIonqPublic','parseIonqHistory','parseIonqSupplemental'];
 const parserBody=i=> 'export const '+parserNames[i]+'=()=>('+JSON.stringify(i===0?{fields:[{value:1}],periodEnd}:{series:[{points:[{value:1}]}],anchor:{periodEnd}})+');';
 for(let i=0;i<3;i++)put(native,parserPaths[i],parserBody(i));
 for(const p of clientPaths)put(native,p,"throw Error('native client must not execute');");
 put(legacy,clientPaths[0], "export const credential=()=>{throw Error('no real credential');}; export const client=()=>({query:async()=>({results:[{body:'{}',stored_at:1}]})});");
 for(const p of clientPaths.slice(1))put(legacy,p,'export {};');
 const git=args=>execFileSync('git',['-C',legacy,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git(['init']);git(['add','.']);git(['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','-m','fixture']);
 const legacySha=git(['rev-parse','HEAD']);
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const files=[...parserPaths,...clientPaths].map(p=>({path:p,sha256:hash(fs.readFileSync(path.join(native,p)))}));
 const manifest=JSON.stringify({schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',source,root:native,files});
 fs.writeFileSync(path.join(journal,'core-runtime.json'),manifest);
 const cfg={source:legacySha,account:'b'.repeat(32),core:requestId,history:'12345678-1234-4234-8234-123456789abd',coreRelease:{source,requestId,manifestSha256:hash(manifest)}};
 fs.writeFileSync(path.join(data,'pc-writer','config.json'),JSON.stringify(cfg));
 const result=await inspectIonqD1Readback(data);
 assert.equal(result.status,'PASS',JSON.stringify(result));assert.equal(result.sourceSha,source);assert.equal(result.clientSourceSha,legacySha);assert.equal(result.valid,3);
 put(legacy,clientPaths[0],"throw Error('tampered');");
 const rejected=await inspectIonqD1Readback(data);assert.equal(rejected.status,'STATE_UNKNOWN');assert.equal(rejected.code,'IONQ_SOURCE_FILE_UNVERIFIED');assert.deepEqual(rejected.results,[]);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
