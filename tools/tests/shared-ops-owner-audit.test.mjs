import test from 'node:test';
import {projectTechnicalEvidence,normalizeTechnicalEnvelope} from '../independent-cas-projection.mjs';
import assert from 'node:assert/strict';
import fs,{readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {retainIndependentOperationEvidence,independentPublicReceipt} from '../independent-cas-watchdog-runtime.mjs';
import {attachProtectedOperatingAudit,executeIndependentJob} from '../independent-cas-watchdog-runtime.mjs';
import {createInstallationCollector} from '../shared-ops-installation-collector.mjs';
const operation='controller-operating-audit-readonly',request={operation};
const output=()=>({report:{schema:'ZGMINI_PC_RESULT_V1',operation,status:'PASS',code:'OPERATING_AUDIT_READONLY_VERIFIED',result:{status:'PASS',operationalWrites:0}}});
test('owner callback attaches without changing original report',async()=>{
 const raw=output();let calls=0;
 const out=await attachProtectedOperatingAudit(request,raw,async()=>{calls++;return {status:'INCOMPLETE'};});
 assert.equal(calls,1);assert.equal(out.report.status,'PASS');assert.equal(out.report.result.protectedInstallationAudit.status,'INCOMPLETE');assert.equal(raw.report.result.protectedInstallationAudit,undefined);
});
for(const mode of ['other','failed','mismatch','schema'])test('audit rejects '+mode,async()=>{
 const raw=output(),q={...request};
 if(mode==='other')q.operation='core-status';
 if(mode==='failed')raw.report.status='FAIL';
 if(mode==='mismatch')raw.report.operation='core-status';
 if(mode==='schema')raw.report.schema='OTHER';
 assert.equal(await attachProtectedOperatingAudit(q,raw,()=>assert.fail('unexpected callback')),raw);
});
test('callback failure isolated',async()=>{
 const out=await attachProtectedOperatingAudit(request,output(),async()=>{throw Error('private');});
 assert.equal(out.report.status,'PASS');assert.deepEqual(out.report.result.protectedInstallationAudit,{status:'UNKNOWN'});
});
test('technical envelope preserved',async()=>{
 const raw=output();raw.report.result={value:{status:'PASS'},returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'INCOMPLETE',missingFields:['/prior']}};
 const out=await attachProtectedOperatingAudit(request,raw,async()=>({status:'UNKNOWN'}));
 assert.deepEqual(out.report.result.returnContract,raw.report.result.returnContract);assert.equal(out.report.result.value.status,'PASS');assert.equal(out.report.result.value.protectedInstallationAudit.status,'UNKNOWN');
});
test('live clock accepts fresh observation and rejects future observation',async()=>{
 const start='2026-12-19T00:00:00.000Z',later='2026-12-19T00:00:01.000Z',future='2026-12-19T00:00:02.000Z';let clock=start;
 const collector=createInstallationCollector({publicRepositories:['a/b'],providers:{Controller:async()=>{clock=later;return later;},WriterB:async()=>future},verifyEvidence:async(component,observedAt)=>({component,repository:'a/b',observedAt,installedSha:'a'.repeat(40),evidenceSha256:'b'.repeat(64),installationVerified:true,scope:'LANE_INSTALLATION',lane:component})});
 const out=await collector.collect({now:()=>clock,maxAgeMs:1000});assert.deepEqual(Object.keys(out.observations),['5']);
});
test('owner callback wiring source contract',()=>{
 const runner=readFileSync(new URL('../runner-watchdog.mjs',import.meta.url),'utf8'),runtime=readFileSync(new URL('../independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 assert.ok(runner.includes('pollIndependentController({installed:runtimePolicy,readProtectedOperatingAudit:async()=>'));
 assert.ok(runtime.includes('return attachProtectedOperatingAudit(request,output,readProtectedOperatingAudit);'));
 assert.ok(runner.includes('await createProtectedWatchdogInstallationCollector({token,'));
});

const verifiedRow=()=>({status:'VERIFIED',installedSha:'a'.repeat(40),evidenceSha256:'b'.repeat(64),observedAt:'2026-12-19T00:00:00.000Z'});
const auditNames=['Controller','WriterA','WriterB','Core'];
const auditFixture=(complete=false)=>({status:complete?'COMPLETE':'INCOMPLETE',components:Object.fromEntries(auditNames.map((name,i)=>[name,complete||i===0?verifiedRow():{status:'UNKNOWN'}]))});
for(const complete of [false,true])test('protected projection preserves fixed audit '+complete,()=>{
 const audit=auditFixture(complete),out=projectTechnicalEvidence({status:'PASS',protectedInstallationAudit:audit});
 assert.deepEqual(out.value.protectedInstallationAudit,audit);assert.equal(out.returnContract.status,'COMPLETE');
 assert.deepEqual(normalizeTechnicalEnvelope(out),out);
});
for(const [name,mutate] of [
 ['bad sha',a=>a.components.Controller.installedSha='bad'],
 ['bad digest',a=>a.components.Controller.evidenceSha256='bad'],
 ['bad time',a=>a.components.Controller.observedAt='2026-12-19'],
 ['unknown component',a=>a.components.Other={status:'UNKNOWN'}],
 ['missing component',a=>delete a.components.Core],
 ['false complete',a=>a.status='COMPLETE'],
 ['extra private field',a=>a.components.Controller.token='secret'],
 ['unknown with evidence',a=>a.components.WriterA.installedSha='a'.repeat(40)]
])test('protected projection rejects '+name,()=>{
 const audit=auditFixture();mutate(audit);
 const out=projectTechnicalEvidence({status:'PASS',protectedInstallationAudit:audit});
 assert.deepEqual(out.value,{status:'PASS',protectedInstallationAudit:{status:'UNKNOWN'}});
 assert.equal(out.returnContract.status,'INCOMPLETE');assert.deepEqual(out.returnContract.missingFields,['/protectedInstallationAudit']);
 assert.deepEqual(normalizeTechnicalEnvelope(out),out);
});
test('protected projection accepts unknown and leaves unrelated fields unchanged',()=>{
 const ordinary={status:'PASS',component:'Controller',installed:'a'.repeat(40),source:'sha256:'+'b'.repeat(64),operationalWrites:0};
 const baseline=projectTechnicalEvidence(ordinary);
 assert.deepEqual(baseline.value,{status:'PASS',operationalWrites:0});
 const out=projectTechnicalEvidence({...ordinary,protectedInstallationAudit:{status:'UNKNOWN'}});
 assert.deepEqual(out.value,{...baseline.value,protectedInstallationAudit:{status:'UNKNOWN'}});
 assert.deepEqual(out.returnContract,baseline.returnContract);
});

test('projection preserves byte and SHA256 parity before retention',()=>{
 const first=projectTechnicalEvidence({status:'PASS',token:'private',protectedInstallationAudit:auditFixture()});
 const second=normalizeTechnicalEnvelope(first),third=normalizeTechnicalEnvelope(second);
 const bytes=x=>Buffer.from(JSON.stringify(x)),hash=x=>createHash('sha256').update(bytes(x)).digest('hex');
 assert.equal(first.returnContract.protectedFieldCount,1);
 assert.equal(second.returnContract.protectedFieldCount,1);
 assert.deepEqual(bytes(first),bytes(second));assert.equal(hash(first),hash(second));
 assert.deepEqual(bytes(second),bytes(third));assert.equal(hash(second),hash(third));
 assert.deepEqual(first.value,second.value);
});
test('characterize retained bytes versus inline publication',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ops8072-'));
 try{
  const first=projectTechnicalEvidence({status:'PASS',token:'private',protectedInstallationAudit:auditFixture()});
  const ref=retainIndependentOperationEvidence(8072,first,dir);
  const bytes=readFileSync(join(dir,'operation-evidence-8072-'+ref.sha256+'.json'));
  const body=independentPublicReceipt({issueNumber:8072,grade:'A',status:'PASS',code:'OPERATING_AUDIT_READONLY_VERIFIED',operationEvidence:JSON.parse(bytes)});
  const inline=body.split('\n').find(x=>x.startsWith('OPERATION_EVIDENCE: ')).slice('OPERATION_EVIDENCE: '.length);
  assert.deepEqual(Buffer.from(inline),bytes);assert.equal(createHash('sha256').update(inline).digest('hex'),ref.sha256);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('missing receipt reference recovery explicitly marks owner audit unknown',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ops8072-'));
 try{
  const control=join(dir,'control'),receipts=join(dir,'receipts');mkdirSync(join(control,'ledger'),{recursive:true});mkdirSync(receipts);
  const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-audit-repro',operation,sourceSha:'a'.repeat(40),sourceRepository:'a/b',sourceBranch:'main'};
  const issue={number:8072,body:JSON.stringify(request)},receipt={status:'PASS',code:'OPERATING_AUDIT_READONLY_VERIFIED'};
  const report={...output().report,requestId:request.requestId,requestedSourceSha:request.sourceSha,sourceRepository:request.sourceRepository,sourceBranch:request.sourceBranch};
  writeFileSync(join(control,'ledger',request.requestId+'.json'),JSON.stringify({payloadSha:createHash('sha256').update(issue.body).digest('hex'),report}));
  const attached=await attachProtectedOperatingAudit(request,{report},async()=>auditFixture());
  const original=retainIndependentOperationEvidence(issue.number,projectTechnicalEvidence(attached.report.result),receipts);
  // Execute the exact private recovery function from the pinned runtime, with only filesystem/hash dependencies.
  const source=readFileSync(new URL('../independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
  const start=source.indexOf('function retainedOperationEvidence('),end=source.indexOf('// Independent Controller discovery only:',start);
  assert.ok(start>=0&&end>start);
  const recover=new Function('fs','path','createHash','projectTechnicalEvidence','retainIndependentOperationEvidence','normalizeTechnicalEnvelope',source.slice(start,end)+';return retainedOperationEvidence;')(fs,{join},createHash,projectTechnicalEvidence,retainIndependentOperationEvidence,normalizeTechnicalEnvelope);
  const recovered=recover(issue,receipt,control,receipts).operationEvidenceRef;
  assert.ok(recovered);assert.notEqual(recovered.sha256,original.sha256);
  const evidence=JSON.parse(readFileSync(join(receipts,'operation-evidence-8072-'+recovered.sha256+'.json'),'utf8'));
  assert.deepEqual(evidence.value.protectedInstallationAudit,{status:'UNKNOWN'});
  assert.equal(evidence.value.status,'PASS');
  report.result.protectedInstallationAudit=auditFixture(true);
  writeFileSync(join(control,'ledger',request.requestId+'.json'),JSON.stringify({payloadSha:createHash('sha256').update(issue.body).digest('hex'),report}));
  assert.deepEqual(recover(issue,receipt,control,receipts).operationEvidenceRef,recovered);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('normalization ignores invalid prior protected counts',()=>{
 const first=projectTechnicalEvidence({status:'PASS'});
 for(const n of [-1,1.5,100001,'1',null])assert.equal(normalizeTechnicalEnvelope({...first,returnContract:{...first.returnContract,protectedFieldCount:n}}).returnContract.protectedFieldCount,0);
});

import {createOperationEvidenceReader} from '../shared-ops-operation-evidence-reader.mjs';

const transportRepo='ansqhd5774-Choi/zgmini-pc-control',transportOwner=327938088;
const transportHash=b=>createHash('sha256').update(b).digest('hex');
async function transportFixture(size,check){
 const dir=mkdtempSync(join(tmpdir(),'ops8072-transport-'));
 try{
  const make=n=>normalizeTechnicalEnvelope(projectTechnicalEvidence({status:'PASS',protectedInstallationAudit:auditFixture(true),files:Array.from({length:n},()=>({status:'PASS'}))}));
  // Use an allowed identifier array with adjustable length to reach exact UTF-8 byte boundaries.
  const base=make(0);base.value.files=[];
  const fixed=Buffer.byteLength(JSON.stringify(base));
  const pad=size-fixed-2;
  assert.ok(pad>0);
  base.value.files=Array.from({length:Math.floor(pad/7)},()=>true);
  // Build padding from allowed boolean array elements, whose serialized sizes are 5 or 6 bytes.
  let found=false;
  for(let n=Math.floor((size-fixed)/6);n<=Math.ceil((size-fixed)/5);n++){
   const k=size-fixed+1-5*n;
   if(k>=0&&k<=n){base.value.files=Array.from({length:n},(_,i)=>i>=k);found=true;break;}
  }
  assert.ok(found);
  const ref=retainIndependentOperationEvidence(8072,base,dir);assert.equal(ref.bytes,size);
  const bytes=readFileSync(join(dir,'operation-evidence-8072-'+ref.sha256+'.json'));
  const source=readFileSync(new URL('../independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
  const start=source.indexOf('function operationEvidenceDelivery('),end=source.indexOf('function publishIndependentJobReceipt(',start);
  assert.ok(start>=0&&end>start);
  const comments=[];
  const ghJson=args=>{
   if(args[0]==='--paginate')return [comments.slice()];
   assert.equal(args[0],'--method');
   const row={id:comments.length+1,user:{id:transportOwner},body:args.at(-1).slice(5)};comments.push(row);return row;
  };
  const deliver=new Function('fs','path','createHash','ghJson','REPO','OWNER_ID',source.slice(start,end)+';return operationEvidenceDelivery;')(fs,{join},createHash,ghJson,transportRepo,transportOwner);
  const send=()=>deliver({issueNumber:8072,operationEvidenceRef:ref},null,dir);
  const result=send();
  const read=(rows=comments,origin=true)=>createOperationEvidenceReader({token:'fixture',repositories:[{name:transportRepo,private:false}],verifyOrigin:async()=>origin,fetchImpl:async url=>new Response(JSON.stringify(new URL(url).pathname.endsWith('/comments')?rows:{full_name:transportRepo,private:false,id:1442936296}))}).read({issueNumber:8072,ref});
  await check({ref,bytes,result,comments,send,read});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
for(const size of [5999,6000,6001])test('operation evidence transport boundary '+size,async()=>transportFixture(size,async({ref,bytes,result,comments,send,read})=>{
 if(size<6000){assert.equal(result.operationEvidenceDelivery.kind,'INLINE');assert.equal(comments.length,0);assert.deepEqual(Buffer.from(JSON.stringify(result.operationEvidence)),bytes);return;}
 assert.equal(result.operationEvidenceDelivery.kind,'COMMENT_PARTS');assert.equal(comments.length,2);
 assert.deepEqual(send(),result);assert.equal(comments.length,2);
 const out=await read();assert.equal(out.evidenceSha256,ref.sha256);assert.equal(out.transferVerified,true);assert.deepEqual(Buffer.from(JSON.stringify(out.evidence)),bytes);assert.deepEqual(out.evidence.value.protectedInstallationAudit,auditFixture(true));
}));
for(const mode of ['missing','duplicate','tampered','author','origin'])test('operation evidence transport rejects '+mode,async()=>transportFixture(6000,async({comments,read})=>{
 const rows=structuredClone(comments);
 if(mode==='missing')rows.pop();
 if(mode==='duplicate')rows.push({...rows[0],id:99});
 if(mode==='tampered')rows[0].body=rows[0].body.replace(/"chunkSha256":"[a-f0-9]{64}"/,'"chunkSha256":"'+'0'.repeat(64)+'"');
 if(mode==='author')rows[0].user.id=1;
 const codes={missing:'EVIDENCE_INCOMPLETE',duplicate:'EVIDENCE_DUPLICATE',tampered:'EVIDENCE_CHUNK_INTEGRITY',author:'EVIDENCE_AUTHOR',origin:'EVIDENCE_ORIGIN'};
 await assert.rejects(read(rows,mode!=='origin'),new RegExp(codes[mode]));
}));
