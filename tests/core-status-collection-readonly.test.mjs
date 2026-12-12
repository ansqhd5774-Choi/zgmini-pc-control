import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readCore} from '../controller/operations.mjs';

function fixture(t,collection){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-core-collection-readonly-'));
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const dataRoot=path.join(temp,'data');
 const directory=path.join(dataRoot,'pc-writer');
 fs.mkdirSync(directory,{recursive:true});
 fs.writeFileSync(path.join(directory,'local-cycle-last-run.json'),
  JSON.stringify({status:'COMPLETE_WITH_COLLECTION_GAPS'}));
 fs.writeFileSync(path.join(directory,'local-collection-last-run.json'),
  JSON.stringify(collection));
 fs.writeFileSync(path.join(directory,'local-writer-last-run.json'),
  JSON.stringify({status:'VERIFIED'}));
 return readCore(dataRoot,{queryTask:()=>Buffer.from('fixed-task-xml'),
  retiredTaskEvidence:()=> 'APPROVED_RETIRED_ABSENT'});
}

test('core-status returns bounded collection status, feed and fixed failure evidence',t=>{
 const view=fixture(t,{
  at:'2026-12-12T11:06:04.346Z',lane:'core',status:'PARTIAL',
  job:'public-feed',attempted:1,reason:'SOURCE_PARSE_OR_FORMAT_FAILED',
  phase:'FETCH',sourceStatus:'SOURCE_FAILED',
  feeds:[
   {key:'fear-greed',status:'CACHED'},
   {key:'core-pce',status:'FAILED'},
   {key:'private-feed-secret',status:'FAILED'},
  ],
  failureDiagnostic:{
   name:'TypeError',code:'LOCAL_PROVIDER_NETWORK_ERROR',
   location:{module:'worker/growth-input.mjs',line:32,column:9},
   message:'https://private.example/?token=DO_NOT_TRANSFER',
  },
  sourceDiagnostic:{
   provider:'FRED',requested:21,ready:19,missing:['SERIES_PRIVATE_A','SERIES_PRIVATE_B'],
   failed:[{seriesId:'SERIES_PRIVATE_A',status:'HTTP_503',httpStatus:503,
    networkCode:'ETIMEDOUT',requestCount:2,durationMs:1200,
    url:'https://private.example/?key=DO_NOT_TRANSFER'}],
   token:'DO_NOT_TRANSFER',
  },
  quota:{mode:'enforce',guarded:1,warnings:2,events:[{secret:'DO_NOT_TRANSFER'}],
   providers:{SECRET_PROVIDER:{lastError:'DO_NOT_TRANSFER'} }},
  providerDiagnosticWriteFailures:0,
  providers:{'private.example':{requests:99}},
  endpointPaths:{secret:'DO_NOT_TRANSFER'},
  rawBody:'DO_NOT_TRANSFER',
 });
 const projected=view.checkpoints['local-collection-last-run.json'].collection;
 assert.deepEqual(projected,{
  status:'PARTIAL',lane:'core',job:'public-feed',attempted:1,
  at:'2026-12-12T11:06:04.346Z',
  reason:'SOURCE_PARSE_OR_FORMAT_FAILED',phase:'FETCH',sourceStatus:'SOURCE_FAILED',
  feeds:[{key:'fear-greed',status:'CACHED'},{key:'core-pce',status:'FAILED'}],
  failureDiagnostic:{name:'TypeError',code:'LOCAL_PROVIDER_NETWORK_ERROR',
   location:{module:'worker/growth-input.mjs',line:32,column:9}},
  sourceDiagnostic:{provider:'FRED',requested:21,ready:19,missingCount:2,
   failed:[{status:'HTTP_503',httpStatus:503,networkCode:'ETIMEDOUT',
    requestCount:2,durationMs:1200}]},
  quota:{mode:'enforce',guarded:1,warnings:2},
  providerDiagnosticWriteFailures:0,
 });
 assert(!JSON.stringify(view).includes('DO_NOT_TRANSFER'));
 assert(!JSON.stringify(view).includes('private-feed-secret'));
 assert(!JSON.stringify(view).includes('SERIES_PRIVATE'));
});

test('core-status fails closed on unknown lanes, feeds, statuses and raw locations',t=>{
 const view=fixture(t,{
  at:'not-a-time',lane:'other-lane',status:'PARTIAL',job:'secret-job',
  attempted:-1,reason:'https://private.example/secret',phase:'PRIVATE_PHASE',
  sourceStatus:'TOKEN_SECRET',feeds:[
   {key:'unapproved-feed',status:'FAILED'},
   {key:'fear-greed',status:'TOKEN_SECRET'},
  ],
  failureDiagnostic:{
   name:'PrivateError',code:'PRIVATE_ERROR',
   location:{module:'C:\\\\private\\\\file.mjs',line:1,column:1},
   stack:'DO_NOT_TRANSFER',
  },
  sourceDiagnostic:{provider:'ALPACA',token:'DO_NOT_TRANSFER'},
  quota:{mode:'admin',guarded:-1,warnings:100001},
  providerDiagnosticWriteFailures:100001,
  raw:'DO_NOT_TRANSFER',
 });
 const projected=view.checkpoints['local-collection-last-run.json'].collection;
 assert.deepEqual(projected,{
  status:'PARTIAL',feeds:[],
 });
 assert(!JSON.stringify(view).includes('DO_NOT_TRANSFER'));
 assert(!JSON.stringify(view).includes('private.example'));
});

test('core-status preserves empty-but-valid collection projection without arbitrary fields',t=>{
 const view=fixture(t,{status:'COMPLETE',lane:'core',job:'macro',
  feeds:[],quota:{mode:'observe',guarded:0,warnings:0}});
 assert.deepEqual(view.checkpoints['local-collection-last-run.json'].collection,{
  status:'COMPLETE',lane:'core',job:'macro',feeds:[],quota:{mode:'observe',guarded:0,warnings:0}
 });
});
