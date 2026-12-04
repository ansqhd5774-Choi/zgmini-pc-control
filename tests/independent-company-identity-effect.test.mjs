import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {identityCollectionSchema,identitySourceSha,validateIdentityCollectionRequest,identityCollectionContext,fixedIdentityTransport,runFixedIdentityCollection,stageFixedIdentitySource,pollFixedIdentityCollection,authenticateIdentityCollectionIssue,executeClaimedIdentityWorker,observeFixedIdentityCollection,matchRetainedIdentitySources,projectFixedIdentityReceipt,deliverFixedIdentityResult} from '../tools/independent-cas-operation-handlers.mjs';
const req={schema:identityCollectionSchema,requestId:'18830000-5726-4aa1-8b01-202612040001',sourceSha:identitySourceSha};
const urls=['https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt','https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt','https://www.sec.gov/files/company_tickers_exchange.json'];
function fixture(){
 // Windows hosted TEMP may itself use a junction/short path. Create the
 // fixture under its actual canonical directory; production still rejects aliases.
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'identity-effect-')));
 const [base,workspace,permit]=['base','workspace','permit'].map(x=>{const p=path.join(root,x);fs.mkdirSync(p);return p});
 fs.writeFileSync(path.join(permit,'sec-shared-reservations.json'),JSON.stringify({version:1,lastReservedAt:null,cooldownUntil:0}));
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

test('fixed source staging binds the exact export and rejects altered bytes',async()=>{
 const ctx=fixture();
 try{
  const entry='scripts/research/company-universe-intake.mjs',bytes=Buffer.from('export function acquireIdentityResearch(){}');
  const stageSource=async(r,root)=>{
   assert.equal(r.sourceSha,identitySourceSha);assert.equal(r.entry,entry);assert.equal(r.exportName,'acquireIdentityResearch');
   const file=path.join(root,entry);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
   return {sourceSha:r.sourceSha,treeSha:'b'.repeat(40),files:[{path:entry,sha256:createHash('sha256').update(bytes).digest('hex')}]};
  };
  assert.equal((await stageFixedIdentitySource({sourceRoot:ctx.workspace,readJson:async()=>{},stageSource})).files.length,1);
  await assert.rejects(stageFixedIdentitySource({sourceRoot:ctx.workspace,readJson:async()=>{},stageSource:async(...a)=>{const out=await stageSource(...a);fs.appendFileSync(path.join(ctx.workspace,entry),'changed');return out;}}),/SOURCE_UNVERIFIED/);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
const issue=()=>({state:'open',number:5726,title:'pc-company-identity-collection',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-independent'}],body:JSON.stringify(req)});
test('authenticated receipt binds original issue, body and nonce; no replay on pending or unknown',async()=>{
 const ctx=fixture();let calls=0,job,clock=1000;
 try{
  const original=issue(),opts={receipts:ctx.workspace,now:()=>clock,startFixedWorker:async x=>{job=x;calls++}};
  assert.deepEqual(authenticateIdentityCollectionIssue(original),req);
  assert.throws(()=>authenticateIdentityCollectionIssue({...original,user:{id:1,login:'ansqhd5774-Choi'}}),/ISSUE_UNVERIFIED/);
  assert.equal((await pollFixedIdentityCollection(original,opts)).code,'IDENTITY_COLLECTION_STARTED');
  assert.equal((await pollFixedIdentityCollection(original,opts)).code,'IDENTITY_COLLECTION_RUNNING');
  clock+=631000;assert.equal((await pollFixedIdentityCollection(original,opts)).status,'UNKNOWN');
  await assert.rejects(pollFixedIdentityCollection({...original,number:5727},opts),/STATE_UNVERIFIED/);
  await assert.rejects(pollFixedIdentityCollection({...original,body:original.body+' '},opts),/STATE_UNVERIFIED/);
  const result={schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1',requestId:req.requestId,sourceSha:req.sourceSha,issueNumber:original.number,bodyDigest:job.claim.bodyDigest,nonce:job.claim.nonce,status:'PARTIAL',publicationAllowed:false,operationalDbWrites:0,d1Writes:0};
  fs.writeFileSync(job.output,JSON.stringify({...result,nonce:'wrong'}));
  await assert.rejects(pollFixedIdentityCollection(original,opts),/RESULT_UNVERIFIED/);
  fs.writeFileSync(job.output,JSON.stringify(result));assert.equal((await pollFixedIdentityCollection(original,opts)).status,'PARTIAL');
  assert.equal((await pollFixedIdentityCollection(original,opts)).resultSha256,createHash('sha256').update(fs.readFileSync(job.output)).digest('hex'));
  assert.equal(calls,1);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});

test('claimed worker binds exact staged module and publishes one immutable terminal result',async()=>{
 const ctx=fixture();let job,imports=0,acquires=0;
 try{
  const sourceRoot=path.join(ctx.root,'source');fs.mkdirSync(sourceRoot);
  const entry='scripts/research/company-universe-intake.mjs',file=path.join(sourceRoot,entry),bytes=Buffer.from('export function acquireIdentityResearch(){}');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
  const sourceManifest={sourceSha:identitySourceSha,treeSha:'b'.repeat(40),files:[{path:entry,sha256:createHash('sha256').update(bytes).digest('hex')}]};
  const opts={receipts:ctx.workspace,startFixedWorker:async x=>{job=x}};
  assert.equal((await pollFixedIdentityCollection(issue(),opts)).code,'IDENTITY_COLLECTION_STARTED');
  const input={...job,context:ctx,sourceRoot,sourceManifest,loadModule:async p=>{
   assert.equal(p,file);imports++;return {acquireIdentityResearch:async()=>{acquires++;return {status:'PARTIAL',providerCalls:0,outcomes:{}}}};
  }};
  assert.equal((await executeClaimedIdentityWorker(input)).status,'PARTIAL');
  const done=await pollFixedIdentityCollection(issue(),opts);
  assert.equal(done.status,'PARTIAL');assert.equal(done.result.providerCalls,0);
  await assert.rejects(executeClaimedIdentityWorker(input),/RESULT_UNVERIFIED/);
  assert.equal(imports,1);assert.equal(acquires,1);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});

test('SEC-only context failure admits the original directory claim but no SEC transport',async()=>{
 const ctx=fixture();try{
  const result=await observeFixedIdentityCollection(issue(),{receipts:ctx.workspace,env:{},dataRoot:ctx.base});
  // Missing source reader in this fixture: claim survives as UNKNOWN; no replay.
  assert.equal(result.code,'IDENTITY_COLLECTION_LAUNCH_UNVERIFIED');
  const claim=JSON.parse(fs.readFileSync(path.join(ctx.workspace,'identity-collection-'+req.requestId+'.json'),'utf8'));
  assert.equal(claim.directoriesOnly,true);
  assert.equal(claim.requestId,req.requestId);
  const transport=fixedIdentityTransport(async()=>{throw Error('MUST_NOT_CALL')},{directoriesOnly:true});
  await assert.rejects(transport(urls[2]),/SEC_TRANSPORT_DENIED/);
  assert.equal((await observeFixedIdentityCollection(issue(),{receipts:ctx.workspace,env:ctx.env,dataRoot:ctx.base})).code,'IDENTITY_COLLECTION_RUNNING');
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
test('fixed private result delivery reads only retained bytes, retries upload without rerunning effect',async()=>{
 const ctx=fixture();try{
  let job;const original=issue();
  await pollFixedIdentityCollection(original,{receipts:ctx.workspace,startFixedWorker:async x=>{job=x}});
  const result={schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1',requestId:req.requestId,sourceSha:req.sourceSha,issueNumber:original.number,bodyDigest:job.claim.bodyDigest,nonce:job.claim.nonce,status:'PARTIAL',receipts:[],providerCalls:0,summary:{privateMarker:'DO_NOT_PUBLISH'},publicationAllowed:false,operationalDbWrites:0,d1Writes:0};
  fs.writeFileSync(job.output,JSON.stringify(result));
  const resultSha256=createHash('sha256').update(fs.readFileSync(job.output)).digest('hex');
  assert.doesNotMatch(JSON.stringify(projectFixedIdentityReceipt(result)),/DO_NOT_PUBLISH/);
  const repo='ansqhd5774-Choi/zgmini-private-results';let stored,puts=0;
  const api=(endpoint,opt={})=>{
   if(endpoint==='repos/'+repo)return {id:1483026037,private:true,visibility:'private',owner:{id:327938088},full_name:repo,permissions:{push:true}};
   assert.equal(endpoint,'repos/'+repo+'/contents/identity-collection/'+original.number+'/'+resultSha256+'.json');
   if(opt.method==='PUT'){puts++;const bytes=Buffer.from(opt.body.content,'base64');stored={type:'file',sha:createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),size:bytes.length};throw Error('response lost');}
   if(!stored)throw Object.assign(Error('NOT_FOUND'),{status:404});return stored;
  };
  const opts={receipts:ctx.workspace,issue:original,resultSha256,api};
  assert.equal(deliverFixedIdentityResult(opts).status,'PENDING');
  assert.equal(deliverFixedIdentityResult(opts).status,'DELIVERED');
  assert.equal(puts,1);
  assert.equal(deliverFixedIdentityResult({...opts,resultSha256:'a'.repeat(64)}).status,'PENDING');
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});

test('data/workspace failures still block before a claim; strict SEC checks remain unchanged',async()=>{
 const ctx=fixture();
 try{
  const observe=(overrides={})=>observeFixedIdentityCollection(issue(),{receipts:ctx.workspace,env:ctx.env,dataRoot:ctx.base,launch:()=>{throw Error('MUST_NOT_START')},...overrides});
  const absent=path.join(ctx.root,'missing');
  assert.equal((await observe({dataRoot:absent})).code,'IDENTITY_COLLECTION_DATA_ROOT_UNVERIFIED');
  assert.equal((await observe({receipts:ctx.base})).code,'IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED');
  assert.throws(()=>identityCollectionContext({...ctx,env:{...ctx.env,ZGMINI_SEC_SHARED_STATE_ROOT:absent}}),/SEC_ROOT_UNVERIFIED/);
  const ledger=path.join(ctx.env.ZGMINI_SEC_SHARED_STATE_ROOT,'sec-shared-reservations.json');
  fs.unlinkSync(ledger);
  assert.throws(()=>identityCollectionContext(ctx),/SEC_LEDGER_MISSING/);
  fs.writeFileSync(ledger,'SECRET_FIXTURE_INVALID_JSON');
  assert.throws(()=>identityCollectionContext(ctx),/SEC_LEDGER_UNVERIFIED/);
  assert.deepEqual(identityCollectionContext(ctx,{directoriesOnly:true}).env,{});
  assert.deepEqual(fs.readdirSync(ctx.workspace),[]);
  assert.deepEqual(fs.readdirSync(ctx.base),[]);
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
test('directory-only worker reuses pinned collector, retains two receipts and cannot call SEC',async()=>{
 const ctx=fixture();const calls=[];
 try{
  const opts={context:{...ctx,env:{}},directoriesOnly:true,fetchImpl:async(url)=>{calls.push(url);return new Response('directory-data')},loadPinnedAcquire:async()=>async({workspace,runId,fetchImpl,env})=>{
   assert.deepEqual(env,{});
   const run=path.join(workspace,'company-identity-'+runId);fs.mkdirSync(run,{recursive:true});
   const outcomes={};
   for(const [i,key] of ['nasdaq','other'].entries()){
    const file=path.join(run,['nasdaqlisted.txt','otherlisted.txt'][i]);
    if(!fs.existsSync(file)){
     const bytes=Buffer.from(await (await fetchImpl(urls[i])).text());fs.writeFileSync(file,bytes);
     fs.writeFileSync(file+'.receipt.json',JSON.stringify({source:key,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,transportCalls:1,observedAt:'2026-12-04T00:00:00Z'}));outcomes[key]={status:'ACQUIRED_VERIFIED'};
    }else outcomes[key]={status:'REUSED_VERIFIED'};
   }
   await assert.rejects(fetchImpl(urls[2]),/SEC_TRANSPORT_DENIED/);
   return {status:'PARTIAL',outcomes,providerCalls:2};
  }};
  const first=await runFixedIdentityCollection(req,opts);
  assert.equal(first.status,'PARTIAL');assert.equal(first.collectionScope,'NASDAQ_DIRECTORIES_ONLY');
  assert.equal(first.receipts.length,2);assert.equal(first.providerCalls,2);
  const second=await runFixedIdentityCollection(req,opts);
  assert.equal(second.providerCalls,0);assert.deepEqual(calls,urls.slice(0,2));
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});

test('offline match uses retained directory receipts and fixed financial inputs; cannot turn absence into success',async()=>{
 const ctx=fixture();try{
  const receipts=[{source:'nasdaq'},{source:'other'}];
  const partial=await matchRetainedIdentitySources({result:{receipts},context:ctx,requestId:req.requestId,loadMatch:async()=>({matchDirectoryStoredSubmissionCoverage:options=>{
   assert.equal(options.runDirectory,path.join(ctx.workspace,'company-identity-'+req.requestId));
   assert.equal(options.stockFile,path.join(ctx.base,'marketparquet-paid','stock_daily','2026-12-02.parquet.rows.json'));
   assert.equal(options.factsZip,path.join(ctx.base,'manual-input','e1-r5','incoming','companyfacts.zip'));
   return {status:'CANDIDATE',providerCalls:0,operationalWrites:0,publicationAllowed:false,coverage:{total:{cikMatched:1,cikMissing:1}}};
  }})});
  assert.equal(partial.status,'PASS');assert.equal(partial.value.coverage.total.cikMissing,1);
  assert.equal((await matchRetainedIdentitySources({result:{receipts:[]},context:ctx,requestId:req.requestId,loadMatch:async()=>{throw Error('MUST_NOT_LOAD')}})).code,'DIRECTORY_RECEIPTS_INCOMPLETE');
  assert.equal((await matchRetainedIdentitySources({result:{receipts},context:ctx,requestId:req.requestId,loadMatch:async()=>{throw Error('SECRET_FIXTURE')}})).code,'IDENTITY_OFFLINE_MATCH_UNVERIFIED');
 }finally{fs.rmSync(ctx.root,{recursive:true,force:true})}
});
