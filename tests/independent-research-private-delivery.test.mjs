import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deliverRetainedResearchResult,privateResearchRepository} from '../tools/independent-cas-operation-handlers.mjs';
import {projectIndependentResearchReceipt,deliverIndependentResearchReceipt} from '../tools/independent-cas-watchdog-runtime.mjs';

function fixture(t){
 const receipts=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-delivery-'));t.after(()=>fs.rmSync(receipts,{recursive:true,force:true}));
 const value={newArbitraryAnalysis:{weights:[0,1],correlations:null,text:'PRIVATE_ANALYSIS'},futureField:[{unexpected:true}]};
 const artifact={schema:'ZGMINI_RESEARCH_PRIVATE_RESULT_V1',status:'COMPLETED',requestId:'pc-private-test-0001',sourceSha:'a'.repeat(40),nonce:'bound',value};
 const bytes=Buffer.from(JSON.stringify(artifact)),resultSha256=createHash('sha256').update(bytes).digest('hex');
 const summary={sourceSha:artifact.sourceSha,completed:true,resultSha256,checks:[]};
 fs.writeFileSync(path.join(receipts,'research-result-12.json'),bytes);
 fs.writeFileSync(path.join(receipts,'research-'+artifact.requestId+'.json'),JSON.stringify({schema:'ZGMINI_RESEARCH_EXECUTION_V1',issueNumber:12,requestId:artifact.requestId,sourceSha:artifact.sourceSha,nonce:artifact.nonce,terminal:{status:'PASS',code:'RESEARCH_COMPLETED',researchSummary:summary}}));
 let stored,puts=0,timeout=false;
 const repo={id:1483026037,private:true,visibility:'private',owner:{id:327938088},full_name:privateResearchRepository,permissions:{push:true}};
 const api=(endpoint,options={})=>{
  if(endpoint==='repos/'+privateResearchRepository)return repo;
  if(options.method==='PUT'){
   puts++;assert.equal(options.body.sha,undefined);
   stored=Buffer.from(options.body.content,'base64');
   if(timeout){timeout=false;throw Error('TIMEOUT_AFTER_COMMIT');}
  }
  if(!stored)throw Object.assign(Error('missing'),{status:404});
  return {type:'file',size:stored.length,sha:createHash('sha1').update(Buffer.from('blob '+stored.length+'\0')).update(stored).digest('hex')};
 };
 return {receipts,summary,repo,bytes,value,api,get stored(){return stored;},get puts(){return puts;},set stored(v){stored=v;},set timeout(v){timeout=v;},deliver:()=>deliverRetainedResearchResult({receipts,issueNumber:12,summary,api})};
}
test('all nested analysis fields transfer intact privately; public projection carries only a fixed reference',t=>{
 const f=fixture(t),delivery=f.deliver();assert.equal(delivery.status,'DELIVERED');assert.deepEqual(f.stored,f.bytes);
 assert.deepEqual(JSON.parse(f.stored).value,f.value);
 const publicResult=projectIndependentResearchReceipt({...f.summary,privateDelivery:{...delivery,rawValue:f.value},value:f.value});
 assert.equal(publicResult.privateDelivery.path,delivery.path);assert.doesNotMatch(JSON.stringify(publicResult),/PRIVATE_ANALYSIS|futureField|rawValue/);
 assert.equal(f.deliver().status,'DELIVERED');assert.equal(f.puts,1);
});
test('an ambiguous upload is reconciled without re-upload or calculation',t=>{
 const f=fixture(t);f.timeout=true;assert.equal(f.deliver().status,'PENDING');assert.equal(f.puts,1);
 assert.equal(f.deliver().status,'DELIVERED');assert.equal(f.puts,1);
});
for(const mutation of [r=>r.private=false,r=>r.visibility='public',r=>r.id++,r=>r.owner.id++,r=>r.permissions.push=false]){
 test('private destination authentication and visibility are mandatory',t=>{const f=fixture(t);mutation(f.repo);assert.equal(f.deliver().code,'PRIVATE_RESEARCH_DESTINATION_UNVERIFIED');assert.equal(f.puts,0);});
}
test('a conflicting remote artifact is never replaced',t=>{const f=fixture(t);f.stored=Buffer.from('conflict');assert.equal(f.deliver().code,'PRIVATE_RESEARCH_RESULT_CONFLICT');assert.equal(f.puts,0);});
test('tampered local result never reaches the transport',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.receipts,'research-result-12.json'),' ');assert.equal(f.deliver().code,'RESEARCH_RESULT_ARCHIVE_MISMATCH');assert.equal(f.puts,0);});
test('failed checks retain their verdict but completed detailed output remains deliverable',t=>{
 const f=fixture(t),file=path.join(f.receipts,'research-pc-private-test-0001.json'),state=JSON.parse(fs.readFileSync(file));
 state.terminal.status='FAIL';state.terminal.code='RESEARCH_RESULT_CHECK_FAILED';fs.writeFileSync(file,JSON.stringify(state));assert.equal(f.deliver().status,'DELIVERED');
});
test('the runtime transport keeps the full payload in stdin and returns a connector-readable reference',t=>{
 const f=fixture(t),receipt={issueNumber:12,researchSummary:{...f.summary}},run=(bin,args,options)=>{
  assert.equal(args.includes(f.bytes.toString('base64')),false);
  try{return JSON.stringify(f.api(args[1],options.input?{method:'PUT',body:JSON.parse(options.input)}:{}));}
  catch(e){if(e.status===404)throw {stderr:'gh: Not Found (HTTP 404)'};throw e;}
 };
 deliverIndependentResearchReceipt(receipt,{receipts:f.receipts,run});assert.equal(receipt.researchSummary.privateDelivery.status,'DELIVERED');assert.equal(f.puts,1);
 deliverIndependentResearchReceipt(receipt,{receipts:f.receipts,run});assert.equal(f.puts,1);
});
