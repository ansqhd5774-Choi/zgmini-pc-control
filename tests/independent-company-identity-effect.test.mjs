import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {identityCollectionSchema,identitySourceSha,validateIdentityCollectionRequest,identityCollectionContext,fixedIdentityTransport,runFixedIdentityCollection} from '../tools/independent-company-identity-effect.mjs';
const req={schema:identityCollectionSchema,requestId:'18830000-5726-4aa1-8b01-202612040001',sourceSha:identitySourceSha};
const urls=['https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt','https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt','https://www.sec.gov/files/company_tickers_exchange.json'];
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'identity-effect-'));
 const [base,workspace,permit]=['base','workspace','permit'].map(x=>{const p=path.join(root,x);fs.mkdirSync(p);return p});
 fs.writeFileSync(path.join(permit,'sec-shared-reservations.json'),'{}');
 const env={ZGMINI_SEC_SHARED_GUARD_ENABLED:'true',ZGMINI_SEC_SHARED_STATE_ROOT:permit,OTHER_SECRET:'not forwarded'};
 return {root,base,workspace,env};
}
test('fixed identity request has no caller-chosen path, executable or URL',()=>{
 assert.deepEqual(validateIdentityCollectionRequest(req),req);
 for(const extra of [{workspace:'/tmp'},{url:urls[0]},{exportName:'other'},{sourceSha:'a'.repeat(40)}])assert.throws(()=>validateIdentityCollectionRequest({...req,...extra}),/REQUEST_INVALID/);
});
test('transport permits only three single GETs and never follows redirects',async()=>{
 const calls=[],fetch=fixedIdentityTransport(async(url,init)=>{calls.push({url,method:init.method,redirect:init.redirect});return new Response(null,{status:302,headers:{location:'https://example.com'}})});
 for(const url of urls)assert.equal((await fetch(url)).status,302);
 await assert.rejects(fetch(urls[0]),/REPEAT_DENIED/);
 await assert.rejects(fetch('https://example.com'),/TRANSPORT_DENIED/);
 await assert.rejects(fetch(urls[1],{method:'POST'}),/TRANSPORT_DENIED/);
 assert.deepEqual(calls,urls.map(url=>({url,method:'GET',redirect:'manual'})));
});
test('existing SEC state and isolated context required before loading source',async()=>{
 const ctx=fixture();
 try{
  assert.equal(identityCollectionContext(ctx).env.OTHER_SECRET,undefined);
  let loads=0;
  await assert.rejects(runFixedIdentityCollection(req,{context:{...ctx,env:{}},loadPinnedAcquire:async()=>{loads++}}),/SEC_GUARD_UNVERIFIED/);
  assert.throws(()=>identityCollectionContext({...ctx,workspace:ctx.base}),/WORKSPACE_UNVERIFIED/);
  assert.equal(loads,0);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
test('effect validates actual receipt bytes and distinguishes transport from reported attempts',async()=>{
 const ctx=fixture();let calls=0;
 try{
  const opts={context:ctx,fetchImpl:async()=>{calls++;return new Response('data')},loadPinnedAcquire:async({sourceSha,entry,exportName})=>{
   assert.equal(sourceSha,identitySourceSha);assert.equal(entry,'scripts/research/company-universe-intake.mjs');assert.equal(exportName,'acquireIdentityResearch');
   return async({workspace,runId,fetchImpl,env})=>{
    assert.equal(env.OTHER_SECRET,undefined);
    const run=path.join(workspace,'company-identity-'+runId);fs.mkdirSync(run,{recursive:true});
    const outcomes={};
    for(const [i,key] of ['nasdaq','other','sec'].entries()){
     const file=path.join(run,['nasdaqlisted.txt','otherlisted.txt','company_tickers_exchange.json'][i]);
     if(!fs.existsSync(file)){
      const bytes=Buffer.from(await (await fetchImpl(urls[i])).text());fs.writeFileSync(file,bytes);
      fs.writeFileSync(file+'.receipt.json',JSON.stringify({source:key,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,transportCalls:1,observedAt:'2026-12-04T00:00:00Z'}));outcomes[key]={status:'ACQUIRED_VERIFIED'};
     }else outcomes[key]={status:'REUSED_VERIFIED'};
    }
    return {status:'IDENTITY_SNAPSHOT_VERIFIED',outcomes,providerCalls:4};
   };
  }};
  const first=await runFixedIdentityCollection(req,opts);
  assert.equal(first.status,'PASS');assert.equal(first.receipts.length,3);assert.equal(first.providerCalls,3);assert.equal(first.collectorTransportAttempts,4);
  const second=await runFixedIdentityCollection(req,opts);assert.equal(second.providerCalls,0);assert.equal(calls,3);
  fs.appendFileSync(path.join(ctx.workspace,'company-identity-'+req.requestId,'nasdaqlisted.txt'),'changed');
  await assert.rejects(runFixedIdentityCollection(req,opts),/RECEIPT_UNVERIFIED/);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
