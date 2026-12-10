import test from 'node:test';
import assert from 'node:assert/strict';
import {discoveryQuery,readWatchdogGraphql,compareWatchdogInventories} from '../tools/watchdog-discovery-probe.mjs';
const owner={login:'ansqhd5774-Choi',databaseId:327938088,__typename:'User'};
const node=(n=1,title='pc-independent-job',labels=['pc-independent'])=>({number:n,title,state:'OPEN',body:'{}',author:owner,
 labels:{totalCount:labels.length,pageInfo:{hasNextPage:false},nodes:labels.map(name=>({name}))}});
const page=(nodes,total=nodes.length,next=false,cursor=null)=>({data:{viewer:owner,
 repository:{nameWithOwner:'ansqhd5774-Choi/zgmini-pc-control',databaseId:1442936296,isPrivate:false,owner,
 issues:{nodes,totalCount:total,pageInfo:{hasNextPage:next,endCursor:cursor}}},
 rateLimit:{cost:1,remaining:4999,resetAt:'2026-12-10T14:00:00Z'}}});
test('Watchdog probe scopes only exact independent label or full open issues, never mutations',()=>{
 assert.match(discoveryQuery('independent'),/labels:\["pc-independent"\]/);
 assert.doesNotMatch(discoveryQuery('all'),/labels:\[/);
 assert.doesNotMatch(discoveryQuery('all'),/\bmutation\b/);
 assert.throws(()=>discoveryQuery('other'),/SCOPE_INVALID/);
});
test('Watchdog GraphQL complete pages retain source fields and actual costs',()=>{
 const cursors=[];
 const r=readWatchdogGraphql('all',cursor=>{cursors.push(cursor);return cursor===null?page([node(3)],2,true,'a'):page([node(2,'pc-independent-cas-readonly',[])],2);});
 assert.deepEqual(cursors,[null,'a']);assert.equal(r.pages,2);assert.equal(r.cost,2);
 const rest=[{...r.issues[0]},{number:5,pull_request:{}},{...r.issues[1]}];
 assert.equal(compareWatchdogInventories(rest,r.issues).parity,true);
 assert.equal(compareWatchdogInventories(rest,r.issues).restPullRequests,1);
 assert.equal(compareWatchdogInventories(rest,r.issues).restCandidates.cas,1);
 assert.equal(compareWatchdogInventories(rest,r.issues.slice().reverse()).orderEqual,false);
 const changed=r.issues.map((i,n)=>n?i:{...i,body:'{} '});
 assert.deepEqual(compareWatchdogInventories(rest,changed).changed,[3]);
});
test('Watchdog GraphQL rejects identity mismatch, partial errors, incomplete labels and inventory',()=>{
 for(const [alter,code] of [
  [p=>({...p,errors:[{message:'partial'}]}),'RESPONSE_ERROR'],
  [p=>({...p,data:{...p.data,viewer:{...owner,databaseId:0}}}),'IDENTITY_MISMATCH'],
  [p=>{p.data.repository.databaseId=0;return p;},'IDENTITY_MISMATCH'],
  [p=>{p.data.repository.issues.nodes[0].author={...owner,databaseId:0};return p;},'AUTHOR_MISMATCH'],
  [p=>{p.data.repository.issues.nodes[0].labels.pageInfo.hasNextPage=true;return p;},'ISSUE_INCOMPLETE'],
  [p=>{p.data.repository.issues.totalCount=2;return p;},'INVENTORY_INCOMPLETE'],
  [p=>{p.data.repository.issues.pageInfo={hasNextPage:true,endCursor:null};p.data.repository.issues.totalCount=2;return p;},'CURSOR_OR_QUOTA_INVALID'],
  [p=>{p.data.rateLimit.cost=0;return p;},'RATE_EVIDENCE_INVALID']
 ])assert.throws(()=>readWatchdogGraphql('independent',()=>alter(page([node()]))),new RegExp(code));
 assert.throws(()=>readWatchdogGraphql('independent',()=>page([node(1,'other',[])])),/ISSUE_INCOMPLETE/);
 assert.throws(()=>readWatchdogGraphql('all',()=>page([node()],2,true,'same')),/ISSUE_INCOMPLETE|CURSOR_OR_QUOTA_INVALID/);
});

import {normalizeRestProbeIssue} from '../tools/watchdog-discovery-probe.mjs';
test('REST null issue body represents empty text for parity only; malformed non-null body remains rejected',()=>{
 const r=readWatchdogGraphql('all',()=>page([{...node(6330,'unrelated',[]),body:''}])).issues;
 const rest=[{...r[0],body:null}];
 assert.equal(compareWatchdogInventories(rest,r).parity,true);
 assert.equal(rest[0].body,null);
 assert.equal(normalizeRestProbeIssue(rest[0]).body,'');
 assert.throws(()=>normalizeRestProbeIssue({...rest[0],body:7}),/ISSUE_INCOMPLETE/);
 assert.throws(()=>normalizeRestProbeIssue({...rest[0],body:undefined}),/ISSUE_INCOMPLETE/);
 assert.equal(compareWatchdogInventories(rest,[{...r[0],body:'nonempty'}]).parity,false);
});

test('parity identifies differing fields without disclosing contents or accepting newline changes',()=>{
 const r=readWatchdogGraphql('all',()=>page([{...node(1),body:'a\nb'},node(2)])).issues;
 const rest=[{...r[0],body:'a\r\nb'},{...r[1],title:'different',labels:[{name:'other'}]}];
 const result=compareWatchdogInventories(rest,r);
 assert.equal(result.parity,false);
 assert.deepEqual(result.changed,[1,2]);
 assert.deepEqual(result.changedFields,[{number:1,fields:['bodySha256'],body:{restBytes:4,graphqlBytes:3,newlineOnly:true,restCRLF:1,graphqlCRLF:0}},{number:2,fields:['title','labels']}]);
 assert.equal(JSON.stringify(result).includes('a\\r\\nb'),false);
});
