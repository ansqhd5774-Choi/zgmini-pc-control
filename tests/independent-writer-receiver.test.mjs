import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {createMaintenanceAgent,normalizedResult,verifyIndependentWriterCheckout,
 independentWriterExecutionFiles,decodeIndependentWriterApprovalBlob,privateWriterPreparationFields} from '../tools/maintenance-agent.mjs';
import {validateIndependentWriterIssueEnvelope,INDEPENDENT_WRITER_REQUEST_SCHEMA} from '../tools/maintenance-contract.mjs';
import {projectIndependentWriterPreparationFailure} from '../writer-b/independent-receiver-entry.mjs';
import {verifyWriterBImportAvailability} from '../writer-b/import-availability.mjs';
import {independentExecutionRoute} from '../tools/independent-cas-watchdog-runtime.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER='ansqhd5774-Choi';
const A='a'.repeat(40),B='b'.repeat(40),H='c'.repeat(64);
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const request={schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,
 requestId:'12345678-1234-4123-8123-123456789abc',chatId:'12345678-1234-4123-8123-123456789abd',
 operation:'pc-writer-source-install',controlRepository:REPO,preimageIssueNumber:5437,effectSha256:H};
test('independent route accepts only exact Owner-scoped envelope, not arbitrary execution input',()=>{
 assert.equal(independentExecutionRoute({title:request.operation}),'B');
 assert.deepEqual(validateIndependentWriterIssueEnvelope(request,{actor:OWNER}),request);
 for(const invalid of [{...request,command:'any'},{...request,controlRepository:'other/repo'},
  {...request,effectSha256:'wrong'},{...request,requestId:'unsafe'},{...request,preimageIssueNumber:0}]){
  assert.throws(()=>validateIndependentWriterIssueEnvelope(invalid,{actor:OWNER}));
 }
 assert.throws(()=>validateIndependentWriterIssueEnvelope(request,{actor:'github-actions[bot]'}));
});
test('independent Writer result proves exact request, file count and source; no generic PASS or raw output',()=>{
 const r={...request,targetControllerSha:null,writerEffectSha256:H};
 const raw={status:'WRITER_B_INSTALLED_VERIFIED',requestId:r.requestId,effectSha256:H,
  manifestSha256:'d'.repeat(64),sourceSha:A,candidateSourceSha:B,fileCount:10,raw:'never expose'};
 const result=normalizedResult(r,raw,'WRITER_B_INSTALLED_VERIFIED');
 assert.equal(result.status,'SUCCEEDED');assert.equal(result.writerFileCount,10);
 assert.equal(result.writerSourceSha,A);assert.equal(result.writerCandidateSourceSha,B);
 assert.equal(result.actualControllerSha,null);assert.ok(!JSON.stringify(result).includes('never expose'));
 assert.deepEqual(normalizedResult(r,result,result.code),result);
 for(const changed of [{...raw,effectSha256:'a'.repeat(64)},{...raw,requestId:'wrong'},
  {...raw,fileCount:0},{...raw,sourceSha:null},{status:'PASS'}])
  assert.equal(normalizedResult(r,changed,'PASS').status,'UNKNOWN');
});
test('fixed approval Blob bytes must match immutable Git identity and exact approved path',()=>{
 const p='approvals/writer-effects/fixture.json',b=Buffer.from('{"example":true}');
 const f={path:p,type:'file',encoding:'base64',content:b.toString('base64'),
  sha:crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')};
 assert.deepEqual(decodeIndependentWriterApprovalBlob(f,p),b);
 assert.throws(()=>decodeIndependentWriterApprovalBlob({...f,sha:A},p));
 assert.throws(()=>decodeIndependentWriterApprovalBlob(f,'../fixture.json'));
});
test('fixed independent Writer source closure covers each relative static module dependency',()=>{
 for(const rel of independentWriterExecutionFiles.filter(p=>p.endsWith('.mjs'))){
  const source=fs.readFileSync(new URL('../'+rel,import.meta.url),'utf8');
  for(const [,dependency] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"](\.[^'"]+)['"]/g)){
   assert.ok(independentWriterExecutionFiles.includes(path.posix.normalize(path.posix.join(path.posix.dirname(rel),dependency))),rel+' -> '+dependency);
  }
 }
 assert.ok(independentWriterExecutionFiles.includes('r17-writer-b/r17-b-windows-probe.js'));
});
test('independent source checkout verifies installed seven-file pin and every staged executable byte',t=>{
 const checkout=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-stage-test-')));
 t.after(()=>fs.rmSync(checkout,{recursive:true,force:true}));
 fs.mkdirSync(path.join(checkout,'.git'));
 const installedFiles=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs',
  'tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
 const bytes={};for(const rel of [...installedFiles,...independentWriterExecutionFiles]){
  const filename=path.join(checkout,...rel.split('/'));fs.mkdirSync(path.dirname(filename),{recursive:true});
  fs.writeFileSync(filename,bytes[rel]=Buffer.from('fixture '+rel));
 }
 const installed={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:A,
  files:Object.fromEntries(installedFiles.map(rel=>[rel,digest(bytes[rel])]))};
 const gitRun=args=>args[0]==='remote'?Buffer.from('https://github.com/'+REPO+'.git'):
  args[0]==='rev-parse'?Buffer.from(A):args[0]==='status'?Buffer.from(''):
  args[0]==='merge-base'?Buffer.from(''):bytes[args[2].slice(41)];
 assert.equal(verifyIndependentWriterCheckout(checkout,installed,{gitRun}).sourceSha,A);
 fs.writeFileSync(path.join(checkout,'writer-b','installer.mjs'),'changed');
 assert.throws(()=>verifyIndependentWriterCheckout(checkout,installed,{gitRun}),/WRITER_B_STAGE_CONTROL_BYTES_STOP/);
});
test('Writer request cannot invoke the ordinary maintenance observer without installed Receiver origin',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-origin-test-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,independentExecution:true,
  independentReceiverDispatch:()=>true,execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'&&args[1]==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
   throw Error('unexpected effect');
  }});
 const issue={number:5555,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:['pc-independent','pc-maintenance','pc-writer-b-install'].map(name=>({name})),
  body:JSON.stringify(request)};
 const result=await agent.processIssue(issue);
 assert.equal(result.code,'WRITER_B_INDEPENDENT_ORIGIN_STOP');
 assert.equal(agent.loadLedger(request.requestId),null);
});

test('#5551 actual import failure is retained only in the protected local request ledger',()=>{
 let error;
 try{
  verifyWriterBImportAvailability({afterFiles:new Map([['lib/fixture.mjs',Buffer.from("import './private-dependency.mjs';")]]),
   existing:()=>({available:false,reason:'NOT_FOUND'})});
 }catch(e){error=e;}
 assert.equal(error.code,'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP');
 const fields=privateWriterPreparationFields({invoked:false,error,project:projectIndependentWriterPreparationFailure});
 assert.equal(fields.privateWriterPreparation.privateImportDiagnostics.diagnostic.dependencyPath,'lib/private-dependency.mjs');
 const req={...request,targetControllerSha:null,writerEffectSha256:H};
 const result=normalizedResult(req,{status:'BLOCKED'},error.code);
 const ledger={requestId:req.requestId,...fields,result};
 assert.match(JSON.stringify(ledger),/private-dependency/);
 assert.doesNotMatch(JSON.stringify(normalizedResult(req,ledger.result,ledger.result.code)),/private-dependency|privateWriterPreparation|privateImportDiagnostics/);
 assert.deepEqual(privateWriterPreparationFields({invoked:true,error,project:projectIndependentWriterPreparationFailure}),{});
 assert.deepEqual(privateWriterPreparationFields({invoked:false,error}),{});
 assert.deepEqual(privateWriterPreparationFields({invoked:false,error,project:()=>{throw Error('projection failed');}}),{});
 assert.deepEqual(privateWriterPreparationFields({invoked:false,error:{code:error.code,diagnostic:{sourceKind:'APPROVED_AFTER',sourcePath:'lib/fixture.mjs',dependencyPath:'../private',reason:'NOT_FOUND'}},project:projectIndependentWriterPreparationFailure}),{});
});
