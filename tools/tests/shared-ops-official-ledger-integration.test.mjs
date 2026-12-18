import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialResultReader} from '../shared-ops-official-result-reader.mjs';
import {createLedgerBackedInstallationCollector} from '../shared-ops-ledger-backed-installation-collector.mjs';
import {createControllerInstallationVerifier} from '../shared-ops-installation-result-provider.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T00:00:00.000Z',revision='a'.repeat(40),h='b'.repeat(64),requestId='12345678-1234-4123-8123-123456789abc';
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
function fixture(mode){
 const body=JSON.stringify({requestId}),receipt=Buffer.from(JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:1,grade:'B',bodyDigest:digest(body),status:'SUCCEEDED',maintenanceRequestId:requestId}));
 const result=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',code:'REPORT_UPLOAD_VERIFIED',actualControllerSha:revision}));
 const q={route:'INDEPENDENT_B',issueNumber:1,receiptSha256:digest(receipt),revision,resultSha256:digest(result),continuation:false};
 const binding=b=>b.requestId===requestId&&b.resultSha256===q.resultSha256&&b.receiptSha256===q.receiptSha256&&b.revision===revision;
 const calls=[];
 const fetchImpl=async(url,opts)=>{
  assert.equal(opts.method,'GET');const u=new URL(url);assert.equal(u.origin,'https://api.github.com');calls.push(u.pathname);
  const base='/repos/'+repository;let data;
  if(u.pathname===base+'/')data={id:1442936296,full_name:repository,private:false};
  else if(u.pathname===base+'/issues/1')data={number:1,user:{id:327938088,login:'ansqhd5774-Choi'},title:'pc-controller-update',body,labels:[{name:'pc-independent'}]};
  else if(u.pathname===base+'/contents/results/maintenance-'+requestId+'.json'){
   assert.equal(u.searchParams.get('ref'),revision);data={type:'file',path:'results/maintenance-'+requestId+'.json',encoding:'base64',content:result.toString('base64'),size:result.length,sha:digest(Buffer.concat([Buffer.concat([Buffer.from('blob '+result.length),Buffer.from([0])]),result]),'sha1')};
  }else throw Error('unexpected fixture URL');
  return new Response(JSON.stringify(data));
 };
 const deny=async()=>false,missing=async()=>null;
 const base={token:'fixture-only',repositories:[{name:repository,private:false,id:1442936296}],fetchImpl};
 const authorities={verifyRetainedOrigin:deny,verifyEvidenceOrigin:deny,readProtectedReceipt:async()=>mode==='receipt'?Buffer.from('invalid'):receipt,verifyReceiptOrigin:async b=>mode!=='receipt-origin'&&b.bodyDigest===digest(body)&&b.expectedSha256===q.receiptSha256,verifyMaintenanceOrigin:async b=>mode!=='origin'&&binding(b),verifyMaintenanceEvidenceCompleteness:async b=>binding(b)?{authenticated:true,requestId,resultSha256:q.resultSha256,status:mode==='incomplete'?'INCOMPLETE':'COMPLETE'}:null,readPostcheck:async b=>binding(b)?{authenticated:true,requestId,resultSha256:q.resultSha256,evidenceSha256:h,status:mode==='postcheck'?'FAIL':'PASS'}:null};
 const controllerOfficialReader=createOfficialResultReader({...base,authorities});
 const officialReader=createOfficialResultReader({...base,authorities:{...authorities,readProtectedReceipt:missing,verifyReceiptOrigin:deny}});
 const verifier=createControllerInstallationVerifier({readAuthenticatedMaintenanceLedger:async()=>({schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId,status:'PASS',phase:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',targetSha:revision,actualInstalledSha:revision,postcheck:{status:'PASS',actualExecutionSha:revision},evidenceSha256:h}),readAuthenticatedControllerHost:async()=>({repository,actualControllerSha:revision,supervisorIdentityVerified:true,supervisorFresh:mode!=='host',supervisorChildrenVerified:true,controllerFilesVerified:true,evidenceSha256:h,observedAt:now})});
 const collector=createLedgerBackedInstallationCollector({officialReader,controllerOfficialReader,publicRepositories:[repository],now:()=>now,maxAgeMs:1000,ledgerAuthority:{readLedger:async c=>c==='Controller'?{component:c,complete:true,observedAt:now,evidenceSha256:h,entries:[{current:true,scope:'CONTROLLER_INSTALLATION',recordSha256:h,request:q}]}:null,authenticateLedger:async(c,raw)=>raw,verifyCurrentInstallation:async(c,raw)=>verifier(raw)}});
 return {collector,calls};
}
for(const mode of ['normal','receipt','receipt-origin','origin','incomplete','postcheck','host'])test('official Controller chain '+mode,async()=>{
 const {collector,calls}=fixture(mode),out=await collector.collect({now,maxAgeMs:1000});
 assert.ok(calls.length>=2);
 assert.deepEqual(Object.keys(out.observations),mode==='normal'?['5']:[]);
});
