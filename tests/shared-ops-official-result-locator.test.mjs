import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialResultLocator} from '../tools/shared-ops-official-result-locator.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner=327938088,sha='a'.repeat(40),h='b'.repeat(64),id='pc-update-7033d019-110e-46ad-8ce1-8bee425ca4c3',at='2026-12-19T00:00:00.000Z',now='2026-12-19T00:01:00.000Z';
const path='results/maintenance-'+id+'.json',postpath='results/123-1-seat-1.json';
function fixture({pending=false,duplicate=false,reused=false,badBlob=false,truncated=false,old=false,deferred=false,uploadFault=null,blocked=false,historicalBlocked=false,unresolvedAt=false,blobReadFailure=false,postAuthor=41898282,expectPruned=false,issueUpdatedAt=now}={}){
 const user={id:owner},i={id:1,number:1,updated_at:issueUpdatedAt,title:'pc-controller-update',user,state:pending?'open':'closed',body:JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:id,operation:'controller-update',controlRepository:repo,targetControllerSha:sha})},p={id:2,number:2,title:'PC Update '+id+' postcheck',user,state:'closed',body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId:id+'-postcheck',operation:'core-status'})};
 const record={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:id,targetControllerSha:sha,actualControllerSha:sha,status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',lastPass:'PASS',firstFail:'NONE'};
 const c={id:3,user,created_at:at,body:['<!-- zgmini-pc-maintenance-result:'+id+' -->','STATUS: SUCCEEDED','CODE: '+record.code,'ACTUAL_CONTROLLER_SHA: '+sha,'REPORT_UPLOAD: VERIFIED','RESULT_JSON: '+path].join('\n')};
 if(blocked){record.status='BLOCKED';record.code='UPDATE_POST_OPERATION_NOT_ALLOWED';record.lastPass='NONE';record.firstFail=record.code;record.actualControllerSha=null;c.body=c.body.replace('STATUS: SUCCEEDED','STATUS: BLOCKED').replace('CODE: APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED','CODE: '+record.code).replace('ACTUAL_CONTROLLER_SHA: '+sha,'ACTUAL_CONTROLLER_SHA: UNVERIFIED');}
 const upload={id:6,user:uploadFault==='owner'?{id:1}:user,created_at:uploadFault==='time'?'2026-12-18T23:59:00.000Z':at,body:['<!-- zgmini-pc-maintenance-upload:'+id+' -->','REPORT_UPLOAD_VERIFIED','RESULT_JSON: '+(uploadFault==='path'?'wrong':path),'RESULT_TXT: '+path.replace(/\.json$/,'.txt')].join('\n')};
 if(deferred)c.body=c.body.replace('REPORT_UPLOAD: VERIFIED','REPORT_UPLOAD: REPORT_UPLOAD_PENDING');
 const post={schema:'ZGMINI_PC_RESULT_V1',requestId:id+'-postcheck',jobId:'run-123-1-seat-1',operation:'core-status',status:'PASS',code:'CORE_READONLY_DIAGNOSIS',actualExecutionSha:sha,controlSourceSha:sha,startedAt:at,finishedAt:at,exitCode:0,operationalWrites:0,providerCalls:0,d1Writes:0,protectedStateUnchanged:true,protectedBeforeSha256:h,protectedAfterSha256:h,returnContract:{status:'COMPLETE',missingFields:[]},reused};
 const extra={...i,id:8,number:8,updated_at:unresolvedAt||undefined};
 const reader={async get(r,p){assert.equal(r,repo);if(expectPruned&&p==='issues/8/comments')throw Error('HISTORICAL_DETAIL_READ');return {data:p==='issues'?[i,pIssue(),...(unresolvedAt!==false?[extra]:[])]:p==='issues/8/comments'?[]:p==='issues/1/comments'?(duplicate?[c,{...c,id:5}]:deferred&&uploadFault!=='missing'?[c,upload,...(uploadFault==='duplicate'?[{...upload,id:7}]:[])]:[c]):[{id:4,user:{id:postAuthor},body:'<!-- zgmini-pc-result:123:1:1 -->'}],link:truncated?'rel="next"':null};function pIssue(){return {...fixturePost};}},async snapshotFile(s,r,p){if(blobReadFailure)throw Error('GITHUB_HTTP_404');const bytes=Buffer.from(JSON.stringify(p===path?record:post));assert.ok([path,postpath].includes(p));return {bytes,revision:sha,blobSha:badBlob?'0'.repeat(40):createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex')};}};
 const fixturePost=p;
 return createOfficialResultLocator({reader})({repository:repo,snapshot:{[repo]:sha},now:old?'2026-12-19T12:00:00.000Z':now,maxAgeMs:300000});
}
test('official installation and original postcheck',async()=>{const r=await fixture();assert.equal(r.requestId,id);assert.equal(r.postcheckPath,postpath);assert.equal(r.postcheckLatestVerified,true);});
test('pending, ambiguous, corrupt or truncated evidence fails closed',async()=>{for(const k of ['pending','duplicate','badBlob','truncated'])assert.equal(await fixture({[k]:true}),null,k);});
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
