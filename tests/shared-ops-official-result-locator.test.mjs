import {renderBoundedReport} from '../controller/report-upload-verified.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialResultLocator,createOfficialCoreResultLocator} from '../tools/shared-ops-official-result-locator.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner=327938088,sha='a'.repeat(40),h='b'.repeat(64),id='pc-update-7033d019-110e-46ad-8ce1-8bee425ca4c3',at='2026-12-19T00:00:00.000Z',now='2026-12-19T00:01:00.000Z';
const path='results/maintenance-'+id+'.json',postpath='results/123-1-seat-1.json';
function fixture({queueDiagnostic=false,pending=false,openCompleted=false,openPost=false,missingPost=false,duplicate=false,reused=false,badBlob=false,truncated=false,old=false,deferred=false,uploadFault=null,blocked=false,historicalBlocked=false,unresolvedAt=false,blobReadFailure=false,postAuthor=41898282,expectPruned=false,issueUpdatedAt=now}={}){
 const user={id:owner},i={id:1,number:1,updated_at:issueUpdatedAt,title:'pc-controller-update',user,state:pending||openCompleted?'open':'closed',body:JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:id,operation:'controller-update',controlRepository:repo,targetControllerSha:sha})},p={id:2,number:2,title:'PC Update '+id+' postcheck',user,state:openPost?'open':'closed',body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId:id+'-postcheck',operation:'core-status'})};
 const record={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:id,targetControllerSha:sha,actualControllerSha:sha,status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',lastPass:'PASS',firstFail:'NONE'};
 const c={id:3,user,created_at:at,body:['<!-- zgmini-pc-maintenance-result:'+id+' -->','STATUS: SUCCEEDED','CODE: '+record.code,'ACTUAL_CONTROLLER_SHA: '+sha,'REPORT_UPLOAD: VERIFIED','RESULT_JSON: '+path].join('\n')};
 if(blocked){record.status='BLOCKED';record.code='UPDATE_POST_OPERATION_NOT_ALLOWED';record.lastPass='NONE';record.firstFail=record.code;record.actualControllerSha=null;c.body=c.body.replace('STATUS: SUCCEEDED','STATUS: BLOCKED').replace('CODE: APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED','CODE: '+record.code).replace('ACTUAL_CONTROLLER_SHA: '+sha,'ACTUAL_CONTROLLER_SHA: UNVERIFIED');}
 const upload={id:6,user:uploadFault==='owner'?{id:1}:user,created_at:uploadFault==='time'?'2026-12-18T23:59:00.000Z':at,body:['<!-- zgmini-pc-maintenance-upload:'+id+' -->','REPORT_UPLOAD_VERIFIED','RESULT_JSON: '+(uploadFault==='path'?'wrong':path),'RESULT_TXT: '+path.replace(/\.json$/,'.txt')].join('\n')};
 if(deferred)c.body=c.body.replace('REPORT_UPLOAD: VERIFIED','REPORT_UPLOAD: REPORT_UPLOAD_PENDING');
 const post={schema:'ZGMINI_PC_RESULT_V1',requestId:id+'-postcheck',jobId:'run-123-1-seat-1',operation:'core-status',status:'PASS',code:'CORE_READONLY_DIAGNOSIS',actualExecutionSha:sha,controlSourceSha:sha,startedAt:at,finishedAt:at,exitCode:0,operationalWrites:0,providerCalls:0,d1Writes:0,protectedStateUnchanged:true,protectedBeforeSha256:h,protectedAfterSha256:h,returnContract:{status:'COMPLETE',missingFields:[]},reused};
 const extra={...i,id:8,number:8,updated_at:unresolvedAt||undefined};
 const reader={async get(r,p){assert.equal(r,repo);if(expectPruned&&p==='issues/8/comments')throw Error('HISTORICAL_DETAIL_READ');return {data:p==='issues'?[i,pIssue(),...(unresolvedAt!==false?[extra]:[])]:p==='issues/8/comments'?[]:p==='issues/1/comments'?(pending?[]:duplicate?[c,{...c,id:5}]:deferred&&uploadFault!=='missing'?[c,upload,...(uploadFault==='duplicate'?[{...upload,id:7}]:[])]:[c]):missingPost?[]:[{id:4,user:{id:postAuthor},body:'<!-- zgmini-pc-result:123:1:1 -->'}],link:truncated?'rel="next"':null};function pIssue(){return {...fixturePost};}},async snapshotFile(s,r,p){if(blobReadFailure)throw Error('GITHUB_HTTP_404');const bytes=Buffer.from(JSON.stringify(p===path?record:post));assert.ok([path,postpath].includes(p));return {bytes,revision:sha,blobSha:badBlob?'0'.repeat(40):createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex')};}};
 const fixturePost=p;
 return createOfficialResultLocator({reader})({repository:repo,snapshot:{[repo]:sha},now:old?'2026-12-19T12:00:00.000Z':now,maxAgeMs:300000,queueDiagnostic});
}
test('official installation and original postcheck',async()=>{const r=await fixture();assert.equal(r.requestId,id);assert.equal(r.postcheckPath,postpath);assert.equal(r.postcheckLatestVerified,true);});
test('pending, ambiguous, corrupt or truncated evidence fails closed',async()=>{for(const k of ['pending','duplicate','badBlob','truncated'])assert.equal(await fixture({[k]:true}),null,k);});
test('open issue with authenticated terminal receipt is discoverable',async()=>{const r=await fixture({openCompleted:true});assert.equal(r.requestId,id);assert.equal(r.postcheckPath,postpath);});
test('open issue with invalid terminal evidence fails closed',async()=>{for(const k of ['duplicate','badBlob','blocked','blobReadFailure'])assert.equal(await fixture({openCompleted:true,[k]:true}),null,k);});
test('reused postcheck does not become original observation',async()=>{const r=await fixture({reused:true});assert.equal(r.requestId,id);assert.equal(r.postcheckPath,undefined);});

test('historical receipts remain discoverable after live TTL',async()=>{const r=await fixture({old:true});assert.equal(r.requestId,id);assert.equal(r.observedAt,at);assert.equal(r.postcheckPath,postpath);});

test('deferred official upload preserves original installation observation',async()=>{const r=await fixture({deferred:true});assert.equal(r.requestId,id);assert.equal(r.observedAt,at);assert.equal(r.postcheckPath,postpath);});
test('deferred upload rejects missing, foreign, mismatched, earlier or duplicate receipts',async()=>{for(const uploadFault of ['missing','owner','path','time','duplicate'])assert.equal(await fixture({deferred:true,uploadFault}),null,uploadFault);});

test('blocked receipt with null actual SHA never becomes successful installation',async()=>{assert.equal(await fixture({blocked:true}),null);});

test('historical incomplete receipt cannot block a later authenticated result',async()=>{const r=await fixture({unresolvedAt:'2026-12-18T23:59:00Z'});assert.equal(r.requestId,id);assert.equal(r.postcheckPath,postpath);});
test('newer or equal unresolved receipt blocks selection',async()=>{for(const unresolvedAt of [at,now])assert.equal(await fixture({unresolvedAt}),null);});
test('unknown unresolved time bound blocks selection',async()=>{assert.equal(await fixture({unresolvedAt:null}),null);});
test('missing original blob fails closed',async()=>{assert.equal(await fixture({blobReadFailure:true}),null);});

test('postcheck accepts official Actions author only',async()=>{assert.equal((await fixture()).postcheckLatestVerified,true);for(const postAuthor of [owner,1])assert.equal((await fixture({postAuthor})).postcheckPath,undefined);});

test('strictly older issue upper bound prunes historical detail request',async()=>{const r=await fixture({unresolvedAt:'2026-12-18T23:59:00Z',expectPruned:true});assert.equal(r.requestId,id);assert.equal(r.postcheckLatestVerified,true);});
test('receipt later than issue update upper bound fails closed',async()=>{assert.equal(await fixture({issueUpdatedAt:'2026-12-18T23:59:00Z'}),null);});


const coreRepo='ansqhd5774-Choi/zgmini';
function coreFixture({fault='',two=false}={}){
 const digest=(algorithm,value)=>createHash(algorithm).update(value).digest('hex');
 const make=(n,finishedAt)=>{
  const requestId='pc-core-status-'+n,jobId='run-90'+n+'-1-seat-1',user={id:owner};
  const issue={id:n,number:n,title:'pc-independent-job',user,state:'closed',created_at:'2026-12-18T23:50:00Z',updated_at:now,body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',operation:'core-status',requestId,sourceRepository:coreRepo,sourceBranch:'main',sourceSha:sha})};
  const nativeCore={status:'PASS',mode:'NATIVE',code:'NATIVE_CORE_OBSERVED',operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,selected:{status:'VERIFIED',sourceSha:sha,manifestSha256:h},active:{status:'IDLE',verified:false}};
  const raw=JSON.stringify({value:{status:'PASS',core:{nativeCore:fault==='activeMismatch'?{...nativeCore,active:{status:'VERIFIED',verified:true,sourceSha:sha,manifestSha256:h,taskOriginVerified:true}}:nativeCore}},returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'COMPLETE'}});
  const resultPath='results/90'+n+'-1-seat-1.json';
  const record={schema:'ZGMINI_PC_RESULT_V1',executionRoute:'INDEPENDENT_WATCHDOG',operation:'core-status',status:'PASS',requestId,jobId,seat:1,sourceRepository:coreRepo,sourceBranch:'main',requestedSourceSha:sha,actualExecutionSha:sha,nativeCore,reportTransfer:{status:'NATIVE_SUMMARY',code:'FIXED_NATIVE_PROJECTION'}};
  const receipt={id:n*10+1,user,created_at:now,updated_at:now,body:['<!-- zgmini-independent-job:'+n+' -->','Independent Controller A — PASS','','executionRoute=INDEPENDENT_WATCHDOG; issue='+n+'; code=CORE_READONLY_DIAGNOSIS; actualExecutionSha='+sha,'','OPERATION_EVIDENCE: '+raw,'','OPERATION_EVIDENCE_DELIVERY: '+JSON.stringify({status:'DELIVERED',kind:'INLINE',sha256:fault==='hash'?'0'.repeat(64):digest('sha256',raw)})].join('\n')};
  const diagnostic={id:n*10+2,user,created_at:now,updated_at:now,body:['<!-- zgmini-independent-diagnostic-v1:'+n+' -->','Independent A fixed diagnostic (saved result; no replay)','',''+JSON.stringify({historical:{operation:'core-status',status:'PASS',finishedAt,jobId,seat:1,nativeCore}}),'','https://github.com/'+repo+'/blob/main/'+resultPath,...(fault==='missingTxtLink'?[]:['https://github.com/'+repo+'/blob/main/'+resultPath.replace(/\.json$/,'.txt')])].join('\n')};
  if(fault==='publicOnly'||fault==='partialInline')receipt.body=receipt.body.split('\n').filter(x=>!x.startsWith('OPERATION_EVIDENCE: ')&&(fault==='partialInline'||!x.startsWith('OPERATION_EVIDENCE_DELIVERY: '))).join('\n');
  if(fault==='author')receipt.user={id:1};
  if(fault==='edited')diagnostic.updated_at='2026-12-19T00:02:00Z';
  return {issue,comments:[receipt,diagnostic],record,resultPath};
 };
 const first=make(8004,fault==='stale'?'2026-12-18T23:51:00.000Z':at);
 const second=make(8003,fault==='tie'?at:'2026-12-19T00:00:30.000Z');
 const rows=two?[first,second]:[first];
 if(fault==='unresolved')second.comments=[];
 let verified;
 const reader={async get(r,p,params){
  assert.equal(r,repo);
  if(p==='issues'){
   if(fault==='missingPage')return {data:Array.from({length:100},(_,i)=>({...first.issue,id:i+1})),link:null};
   if(fault==='duplicatePage')return {data:[first.issue],link:'rel="next"'};
   if(fault==='limit')return {data:[{...first.issue,id:params.page}],link:'rel="next"'};
   if(two)return {data:[rows[params.page-1].issue],link:params.page===1?'rel="next"':null};
   return {data:[first.issue],link:null};
  }
  return {data:rows.find(x=>p==='issues/'+x.issue.number+'/comments').comments,link:null};
 },async snapshotFile(s,r,p){
  const row=rows.find(x=>x.resultPath===p.replace(/\.txt$/,'.json')),isTxt=p.endsWith('.txt');
  if(isTxt&&fault==='missingTxt')throw Error('NOT_FOUND');
  const rendered=renderBoundedReport(row.record,32768),bytes=Buffer.from(isTxt?rendered.txt+(fault==='txtMismatch'?'changed':''):rendered.json);
  return {bytes,revision:isTxt&&fault==='txtRevision'?'0'.repeat(40):sha,blobSha:fault==='blob'||(isTxt&&fault==='txtBlob')?'0'.repeat(40):digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))};
 }};
 const locate=createOfficialCoreResultLocator({reader,...(fault==='publicOnly'?{}:{verifyOrigin:async x=>{verified=x;return fault!=='origin';}})});
 return {run:()=>locate({snapshot:{[repo]:sha},now,maxAgeMs:300000}),verified:()=>verified};
}
test('Core locator returns verified official inline evidence',async()=>{
 const f=coreFixture(),r=await f.run();assert.ok(r);assert.equal(r.repository,coreRepo);assert.equal(r.observedAt,at);assert.equal(r.authenticated,true);assert.equal(r.record.result.core.nativeCore.selected.sourceSha,sha);assert.equal(f.verified().issueNumber,8004);
});
for(const fault of ['hash','blob','author','edited','missingPage','duplicatePage','limit','stale','origin','missingTxtLink','missingTxt','txtMismatch','txtRevision','txtBlob']){
 test('Core locator rejects '+fault,async()=>assert.equal(await coreFixture({fault}).run(),null));
}
test('Core locator selects actual latest completion across pages',async()=>{
 const f=coreFixture({two:true});assert.equal((await f.run()).observedAt,'2026-12-19T00:00:30.000Z');assert.equal(f.verified().issueNumber,8003);
});
for(const fault of ['unresolved','tie'])test('Core locator rejects '+fault+' latest candidate',async()=>assert.equal(await coreFixture({two:true,fault}).run(),null));
test('Core locator rejects invalid supplied origin authority',()=>assert.throws(()=>createOfficialCoreResultLocator({reader:{get(){},snapshotFile(){}},verifyOrigin:true}),/CORE_LOCATOR_POLICY/));
test('Core locator accepts fixed public pair without inline or external authority',async()=>assert.ok(await coreFixture({fault:'publicOnly'}).run()));
for(const fault of ['partialInline','activeMismatch'])test('Core locator rejects '+fault,async()=>assert.equal(await coreFixture({fault}).run(),null));

test('open postcheck accepts original authenticated completion',async()=>{const r=await fixture({openCompleted:true,openPost:true});assert.equal(r.postcheckPath,postpath);assert.equal(r.postcheckLatestVerified,true);});
test('open postcheck without original evidence remains unverified',async()=>{for(const options of [{missingPost:true},{reused:true},{postAuthor:1}]){const r=await fixture({openPost:true,...options});assert.equal(r.requestId,id);assert.equal(r.postcheckPath,undefined);}});

test('queue diagnostic retains older unresolved issue without changing latest result',async()=>{
 const options={unresolvedAt:'2026-12-18T23:59:00Z'};
 assert.equal((await fixture(options)).postcheckPath,postpath);
 const q=await fixture({...options,queueDiagnostic:true});
 assert.equal(q.candidateCount,2);assert.equal(q.receipts.length,1);
 assert.deepEqual(q.unresolved,[{issueNumber:8,code:'RECEIPT_CONTRACT'}]);
 assert.equal(q.publicationAllowed,false);
});
test('queue diagnostic retains missing blob and rejects truncated pages',async()=>{
 const q=await fixture({queueDiagnostic:true,blobReadFailure:true});
 assert.equal(q.receipts.length,0);assert.equal(q.unresolved[0].code,'RECEIPT_BLOB_UNAVAILABLE');
 assert.equal(await fixture({queueDiagnostic:true,truncated:true}),null);
});

import {reconcileOfficialControllerQueue} from '../tools/shared-ops-controller-installation-state.mjs';
test('queue reconciliation preserves unresolved and local-only evidence without publication',async()=>{
 const q=await fixture({queueDiagnostic:true,unresolvedAt:'2026-12-18T23:59:00Z'});
 const context={now,maxAgeMs:300000,snapshot:{[repo]:sha}};
 const inventory={authenticated:true,publicationAllowed:true,evidenceSha256:h,record:{maintenance:{status:'PASS',observedAtUtc:at,maintenanceFilesVerified:true,installLockReadbackVerified:true,installLockHeld:false,installLockRecoveryRequired:false},controllerLedgerObservation:{schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',complete:false,orphanCount:4,entries:[{issueNumber:1,requestId:id,targetSha:sha,receiverStatus:'RUNNING',executionStatus:'RUNNING'},{issueNumber:9}]}}};
 const v=reconcileOfficialControllerQueue(q,inventory,context);
 assert.equal(v.publicationAllowed,false);assert.equal(v.complete,false);assert.equal(v.orphanCount,4);
 assert.deepEqual(v.localOnlyIssueNumbers,[9]);assert.equal(v.rows.length,2);assert.equal(v.rows[0].identityMatched,true);
 assert.ok(v.rows.every(x=>x.state==='UNKNOWN'));
 for(const patch of [{requestId:'wrong'},{targetSha:'0'.repeat(40)}]){
  const changed={...q,receipts:q.receipts.map(x=>({...x,...patch}))};
  assert.equal(reconcileOfficialControllerQueue(changed,inventory,context).rows[0].identityMatched,false);
 }
 assert.equal(reconcileOfficialControllerQueue({...q,unresolved:[]},inventory,context),null);
 assert.equal(reconcileOfficialControllerQueue(q,{...inventory,authenticated:false},context),null);
});
