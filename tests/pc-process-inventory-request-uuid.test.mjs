import test from 'node:test';
import assert from 'node:assert/strict';
import {makeProcessInventoryRequest} from '../tools/pc-process-inventory-request.mjs';
import {authenticateProcess,SCHEMA,ROLE_OPERATION,TITLE} from '../tools/pc-process-inventory-readonly.mjs';
import {authenticate as authenticateHost} from '../tools/pc-host-inventory-readonly.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const id='f1862baf-a7ce-474d-98ab-08fb28198a89';
const env={GITHUB_REPOSITORY:REPO,GITHUB_ACTOR:'ansqhd5774-Choi',
 GITHUB_REF:'refs/heads/main',GITHUB_EVENT_NAME:'issues',
 GITHUB_RUN_ID:'49850922033',GITHUB_RUN_ATTEMPT:'1'};
function issue(body){
 return {action:'opened',
  repository:{full_name:REPO,private:true},
  issue:{number:7901,title:TITLE,user:{login:'ansqhd5774-Choi'},body:JSON.stringify(body)}};
}
function coded(fn,code){assert.throws(fn,e=>e.code===code);}
test('safe generator produces exact approved scope and a valid UUID',()=>{
 const req=makeProcessInventoryRequest({uuid:()=>id});
 assert.deepEqual(Object.keys(req).sort(),['operation','probe','requestId','role','schema']);
 assert.equal(req.schema,SCHEMA);
 assert.equal(req.operation,ROLE_OPERATION);
 assert.equal(authenticateProcess(issue(req),env,'operating').requestId,id);
});
test('bad request ID is rejected explicitly before Host normalization',()=>{
 const original=makeProcessInventoryRequest({uuid:()=>id});
 for(const bad of ['2060-cnn-minute-cadence-20261217-01','../../escape','',null]){
  const req={...original,requestId:bad};
  coded(()=>authenticateProcess(issue(req),env,'operating'),'REQUEST_ID_INVALID');
  coded(()=>makeProcessInventoryRequest({uuid:()=>bad}),'REQUEST_ID_INVALID');
 }
});
test('actual Host contract distinguishes request ID and scope errors',()=>{
 const requestId=id,base={schema:'ZGMINI_PC_HOST_INVENTORY_REQUEST_V1',
  operation:'host-inventory-readonly',requestId,role:'operating'};
 const e=issue(base);e.issue.title='pc-host-inventory-readonly';
 assert.equal(authenticateHost(e,env,'operating').requestId,id);
 const bad=issue({...base,requestId:'2060-cnn-minute-cadence-20261217-01'});
 bad.issue.title='pc-host-inventory-readonly';
 coded(()=>authenticateHost(bad,env,'operating'),'REQUEST_ID_INVALID');
 const off=issue({...base,cmd:'arbitrary'});off.issue.title='pc-host-inventory-readonly';
 coded(()=>authenticateHost(off,env,'operating'),'REQUEST_SCOPE_INVALID');
});
test('generator refuses non-approved probes and roles',()=>{
 coded(()=>makeProcessInventoryRequest({role:'handoff',uuid:()=>id}),'REQUEST_SCOPE_INVALID');
 coded(()=>makeProcessInventoryRequest({probe:'run-shell',uuid:()=>id}),'REQUEST_SCOPE_INVALID');
});
