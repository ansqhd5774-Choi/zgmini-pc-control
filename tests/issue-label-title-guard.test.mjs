import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateIssueLabelTitle as evaluate,formatMismatch,MARKER,MAINTENANCE_TITLES,EXTRA_WRITER_TITLES} from '../shared-resource/issue-label-title-guard.mjs';
import {APPROVAL_ROUTES} from '../shared-resource/issue-admission.mjs';
import {report} from '../shared-resource/issue-label-title-guard-report.mjs';
const body=JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',operation:'controller-update',secret:'DO_NOT_DISCLOSE'});
const issue={number:8563,state:'open',user:{id:327938088},title:'pc-maintenance',labels:['pc-maintenance'],body};
test('8563 and secret isolation',()=>{
 const r=evaluate(issue);assert.equal(r.status,'MISMATCH');assert.equal(r.recommendedTitle,'pc-controller-update');
 const comment=formatMismatch(r);assert.ok(comment.includes(MARKER));assert.ok(!comment.includes(body));assert.ok(!comment.includes('DO_NOT_DISCLOSE'));
 assert.ok(!formatMismatch(evaluate({...issue,title:'DO_NOT_DISCLOSE',body:'DO_NOT_DISCLOSE'})).includes('DO_NOT_DISCLOSE'));
});
test('maintenance and writer titles',()=>{
 for(const title of MAINTENANCE_TITLES)assert.equal(evaluate({...issue,title}).status,'MATCH',title);
 for(const title of [...EXTRA_WRITER_TITLES,...Object.values(APPROVAL_ROUTES).map(r=>r.title),
 'pc-employment-r6-registered-data-once','r181-protected-route-install','gmh-exact-task-retire-once','cnn-sidecar-onefile-b-install'])
 assert.equal(evaluate({...issue,title,labels:['pc-writer-b-install']}).status,'MATCH',title);
 assert.equal(evaluate({...issue,title:'pc-writer-source-install',labels:['pc-maintenance','pc-independent','pc-writer-b-install']}).status,'MATCH');
});
test('A and postcheck, skip unrelated',()=>{
 const a={...issue,labels:['pc-job']};
 assert.equal(evaluate({...a,title:'pc-job'}).status,'MATCH');
 assert.equal(evaluate({...a,title:'PC Update pc-update-12345678 postcheck'}).status,'MATCH');
 assert.deepEqual(evaluate(a).expectedTitles,['pc-job']);
 assert.equal(evaluate({...issue,pull_request:{}}).status,'SKIPPED');
 assert.equal(evaluate({...issue,labels:[]}).status,'SKIPPED');
});
test('pagination, duplicate suppression, identity and fresh title',async()=>{
 const env={GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',GITHUB_ACTOR_ID:'327938088'};
 const event={action:'opened',sender:{id:327938088},repository:{full_name:env.GITHUB_REPOSITORY,id:1442936296,owner:{id:327938088}},issue};
 let posts=0;
 const api=async(path,data)=>{if(data){posts++;return {};}if(path==='issues/8563')return issue;
 return path.endsWith('page=1')?Array.from({length:100},()=>({body:'other'})):[{body:MARKER}];};
 assert.equal(await report({event,env,api}),'DUPLICATE');assert.equal(posts,0);
 assert.equal(await report({event,env,api:async(path,data)=>{if(data){posts++;return {};}return path==='issues/8563'?issue:[];}}),'COMMENTED');
 assert.equal(posts,1);
 assert.equal(await report({event,env:{...env,GITHUB_ACTOR_ID:'0'},api}),'SKIPPED');
 assert.equal(await report({event,env,api:async()=>({...issue,title:'pc-controller-update'})}),'SKIPPED');
});
