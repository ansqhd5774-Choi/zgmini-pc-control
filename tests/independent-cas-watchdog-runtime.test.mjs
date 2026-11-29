import test from 'node:test';
import assert from 'node:assert/strict';
import {readAuthenticatedIndependentCasRequest} from '../tools/independent-cas-watchdog-runtime.mjs';
const viewer={id:327938088,login:'ansqhd5774-Choi'};
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088}};
function fake(values){let i=0;return (_bin,args)=>JSON.stringify(values[i++]);}
test('authenticated owner and public repository with no request is idle',()=>{
 const run=fake([viewer,repo,[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).status,'IDLE');
});
test('wrong authenticated viewer is blocked',()=>{
 const run=fake([{id:2,login:'other'},repo,[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('wrong repository identity is blocked',()=>{
 const run=fake([viewer,{...repo,id:99},[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('multiple open requests are blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:viewer,body:'{}'};
 const run=fake([viewer,repo,[issue,{...issue,number:5}]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'MULTIPLE_REQUESTS');
});
test('issue by a non-owner is blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:{id:2,login:'other'},body:'{}'};
 const run=fake([viewer,repo,[issue]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_ISSUE_IDENTITY_MISMATCH');
});
