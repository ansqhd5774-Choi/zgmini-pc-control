import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {verifyFscReport,recoverFscLedger,createFscDeliveryApi} from '../controller/fsc-2535-private-ledger-recovery.mjs';
const id='25350000-2535-4e7c-9a51-202612230002';
const report={requestId:id,operation:'fsc-2535-isolated-probe',requestedSourceSha:'29642dccc513997958b76c0730225c481cd47ace',status:'PASS',operationalWrites:0,d1Writes:0,result:{publicationAllowed:false},startedAt:'2026-12-23T04:37:18.129Z',finishedAt:'2026-12-23T04:37:19.813Z',durationMs:1684};
const final={...report,finishedAt:'2026-12-23T04:37:19.814Z',durationMs:1685};
const hash=createHash('sha256').update(JSON.stringify(final)).digest('hex');
const bytes=r=>Buffer.from(JSON.stringify({report:r}));
test('normal final timestamp reconstruction',()=>assert.deepEqual(JSON.parse(verifyFscReport(bytes(report),hash)),final));
test('tampered result rejected',()=>assert.throws(()=>verifyFscReport(bytes({...report,result:{publicationAllowed:false,changed:true}}),hash),/FSC_LEDGER_MISMATCH/));
test('path escape rejected',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-'));try{fs.mkdirSync(path.join(root,'outside'));fs.symlinkSync(path.join(root,'outside'),path.join(root,'ledger'),'junction');await assert.rejects(recoverFscLedger({root,api:()=>assert.fail()}),/FSC_LEDGER_PATH/);}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('duplicate delivery reuses identical blob',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-'));try{fs.mkdirSync(path.join(root,'ledger'));fs.writeFileSync(path.join(root,'ledger',id+'.json'),bytes(report));let remote,puts=0;const api=async(p,o)=>{if(!p.includes('/contents/'))return {id:1483026037,owner:{id:327938088},full_name:'ansqhd5774-Choi/zgmini-private-results',private:true,visibility:'private',permissions:{push:true}};if(o?.method==='PUT'){puts++;const b=Buffer.from(o.body.content,'base64');remote={type:'file',size:b.length,sha:createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex')};return remote;}if(!remote)throw Object.assign(Error(),{status:404});return remote;};await recoverFscLedger({root,api,expectedHash:hash});await recoverFscLedger({root,api,expectedHash:hash});assert.equal(puts,1);}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('client rejects arbitrary endpoint',async()=>await assert.rejects(createFscDeliveryApi(()=>assert.fail())('repos/other'),/FSC_ENDPOINT/));

import {errorCode} from '../controller/common.mjs';
test('worker preserves integrity error code',()=>{try{verifyFscReport(bytes({...report,status:'FAIL'}),hash);assert.fail('accepted');}catch(e){assert.equal(errorCode(e),'FSC_LEDGER_MISMATCH');}});
test('missing ledger directory returns bounded code',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-'));try{await assert.rejects(recoverFscLedger({root,api:()=>assert.fail()}),e=>errorCode(e)==='FSC_LEDGER_PATH');}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('missing ledger file returns bounded code',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'fsc-'));try{fs.mkdirSync(path.join(root,'ledger'));await assert.rejects(recoverFscLedger({root,api:()=>assert.fail()}),e=>errorCode(e)==='FSC_LEDGER_READ');}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('delivery failure returns bounded code without raw stderr',async()=>{await assert.rejects(createFscDeliveryApi(()=>{throw Object.assign(Error('private'),{stderr:'private'});})('repos/ansqhd5774-Choi/zgmini-private-results'),e=>errorCode(e)==='FSC_DELIVERY_PENDING'&&e.message==='FSC_DELIVERY_PENDING');});

for(const [stderr,code] of [['HTTP 401','FSC_DELIVERY_AUTH'],['HTTP 403','FSC_DELIVERY_PERMISSION'],['network timeout','FSC_DELIVERY_PENDING']])test('bounded transport '+code,async()=>{await assert.rejects(createFscDeliveryApi(()=>{throw Object.assign(Error('private'),{stderr});})('repos/ansqhd5774-Choi/zgmini-private-results'),e=>errorCode(e)===code&&e.message===code);});
test('invalid transport JSON',async()=>{await assert.rejects(createFscDeliveryApi(()=>'<invalid>')('repos/ansqhd5774-Choi/zgmini-private-results'),e=>errorCode(e)==='FSC_DELIVERY_JSON');});
test('worker only validates and parent delivers',()=>{const worker=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');const engine=fs.readFileSync(new URL('../controller/engine.mjs',import.meta.url),'utf8');const section=worker.split("if(request.operation==='fsc-2535-private-ledger-recovery')")[1].split("if(request.operation===")[0];assert.match(section,/readVerifiedFscLedger/);assert.doesNotMatch(section,/createFscDeliveryApi/);assert.match(engine,/report.code==='FSC_LEDGER_VERIFIED'/);assert.match(engine,/recoverFscLedger\(\{root,api:createFscDeliveryApi\(\)\}\)/);});
