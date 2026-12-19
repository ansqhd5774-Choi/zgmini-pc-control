import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {independentCasObservationRoute,readAuthenticatedIndependentCasRequest,readAuthenticatedIndependentCasRequests,publishIndependentWriterReceipt,matchingWriterReceiptIssue,readTrustedReceiptAclDigest, trustedReceiptDirectory,pollIndependentCasReadOnly} from '../tools/independent-cas-watchdog-runtime.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
const viewer={id:327938088,login:'ansqhd5774-Choi'};
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088}};
function fake(values){
 const [v,r,pages]=values;let i=0;
 return (_bin,args)=>{
  assert.equal(args[1],'graphql');assert.ok(!args.find(x=>x.startsWith('query=')).includes('labels:["pc-independent"]'));
  const rows=pages[i++]??[];
  const nodes=rows.filter(x=>!x.pull_request).map(x=>({number:x.number,title:x.title,state:x.state.toUpperCase(),body:x.body,
   author:x.user?{__typename:'User',login:x.user.login,databaseId:x.user.id}:null,
   labels:{totalCount:(x.labels??[]).length,pageInfo:{hasNextPage:false},nodes:x.labels??[]}}));
  const result=gqlPage(nodes,pages.length>10?1001:pages.flat().filter(x=>!x.pull_request).length,i<pages.length,'cursor'+i);
  result.data.viewer={...gqlOwner,login:v.login,databaseId:v.id};
  result.data.repository.databaseId=r.id;result.data.repository.isPrivate=r.private;
  return JSON.stringify(result);
 };
}
test('authenticated owner and public repository with no request is idle',()=>{
 const run=fake([viewer,repo,[[]]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).status,'IDLE');
});
test('wrong authenticated viewer is blocked',()=>{
 const run=fake([{id:2,login:'other'},repo,[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('wrong repository identity is blocked',()=>{
 const run=fake([viewer,{...repo,id:99},[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('multiple open requests are blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:viewer,body:'{}'};
 const run=fake([viewer,repo,[[issue,{...issue,number:5}]]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'MULTIPLE_REQUESTS');
});
test('issue by a non-owner is blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:{id:2,login:'other'},body:'{}'};
 const run=fake([viewer,repo,[[issue]]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_ISSUE_IDENTITY_MISMATCH');
});

test('valid owner-authored request is admitted only after authenticated reads',()=>{
 const body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)});
 const issue={number:41,title:'pc-independent-cas-readonly',state:'open',user:viewer,body};
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,[[issue]]])});
 assert.equal(result.status,'ADMITTED');assert.equal(result.readerVerified,true);
 assert.equal(result.repository.id,1442936296);
});
test('complete paginated issue inventory is accepted',()=>{
 const issues=Array.from({length:100},(_,i)=>({number:i+1,title:'ordinary',state:'open',user:viewer,body:''}));
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,[issues]])});
 assert.equal(result.status,'IDLE');
});
test('unbounded issue inventory fails closed',()=>{
 const pages=Array.from({length:11},()=>[]);
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,pages])});
 assert.equal(result.code,'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
});

test('runtime remains inert without an installed policy',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{scope:'RUNNER_RECOVERY_ONLY'}});
 assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
 assert.equal(result.executionAuthorized,false);
});
test('runtime rejects an incomplete installed policy',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{scope:'INDEPENDENT_CAS_READONLY_V1',independentCasPolicy:{enabled:true}}});
 assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
});

test('nested install policy is required and top-level scope cannot activate runtime',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{
  scope:'INDEPENDENT_CAS_READONLY_V1',
  independentCasPolicy:{enabled:true}
 }});
 assert.equal(result.status,'IDLE');
 assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
 assert.equal(result.executionAuthorized,false);
});

const validInstalled=policy=>({scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',sha256:'a'.repeat(64),startupSha256:'b'.repeat(64),priorStartupSha256:'c'.repeat(64),approvedTargetSourceSha:'d'.repeat(40),standby:{mode:'ACTIVE_1_STANDBY_2',approved:true},independentCasPolicy:policy});
const validPolicy=()=>{const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(path=>({path,sha256:'b'.repeat(64)}))};return {schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest,bundleManifestSha256:createHash('sha256').update(Buffer.from(JSON.stringify(bundleManifest))).digest('hex'),receiptPathAclSha256:'c'.repeat(64)}};
test('exact nested policy on the real Watchdog INSTALL shape remains blocked in Actions',async()=>{const prior=process.env.GITHUB_ACTIONS;try{process.env.GITHUB_ACTIONS='true';const result=await pollIndependentCasReadOnly({installed:validInstalled(validPolicy())});assert.equal(result.status,'BLOCKED');assert.equal(result.code,'NOT_WATCHDOG_HOST');assert.equal(result.executionAuthorized,false);}finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}});
test('maintenance manifest schema is not accepted as the Watchdog INSTALL file',async()=>{const result=await pollIndependentCasReadOnly({installed:{...validInstalled(validPolicy()),schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',scope:'RUNNER_RECOVERY_ONLY'}});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');});
test('unknown installed policy fields cannot activate independent CAS',async()=>{const policy={...validPolicy(),allowExecution:true};const result=await pollIndependentCasReadOnly({installed:validInstalled(policy)});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');});
test('wrong owner or repository pin cannot activate independent CAS',async()=>{for(const patch of [{ownerId:1},{repositoryId:1},{repository:'other/repo'},{scope:'WRITE'},{enabled:false}]){const result=await pollIndependentCasReadOnly({installed:validInstalled({...validPolicy(),...patch})});assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');}});

test('installed CAS bundle must have the exact ordered nine-file schema and matching manifest digest',async()=>{
 const base=validPolicy();
 for(const mutate of [
  p=>p.bundleManifest.extra=true,
  p=>p.bundleManifest.files.pop(),
  p=>p.bundleManifest.files.reverse(),
  p=>p.bundleManifest.files[0].extra=true,
  p=>p.bundleManifest.files[0].sha256='c'.repeat(64),
  p=>p.bundleManifest.files[0].path='../escape.mjs'
 ]){const policy=structuredClone(base);mutate(policy);const result=await pollIndependentCasReadOnly({installed:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',independentCasPolicy:policy}});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');assert.equal(result.executionAuthorized,false);}
});

test('watchdog verifies the pinned CAS bundle before dynamically loading CAS modules',()=>{
 const source=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 assert.equal(source.includes("import {pollIndependentCasReadOnly} from './independent-cas-watchdog-runtime.mjs';"),false);
 const routes=[
  ['async readControllerReceipt(candidate){','if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return null;',1],
  ['const writerCandidate=async()=>{','if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return null;',0],
  ['async readAuthenticatedCurrentBundle(raw){','if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy)||!verifySharedOpsAuthBeforeImport(installed))return null;',2],
  ['async readAuthenticatedWriterBundleReceipt(q){','if(sha(stable(entry,4194304))!==installed.sha256||!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return denied();',0],
  ['async function pollIndependentInstalledRecovery(){',"if(!verifyIndependentCasBundleBeforeImport(policy))code('INSTALLED_RECOVERY_WATCHDOG_BUNDLE_UNVERIFIED');",1],
  ['async function pollIndependentCas(){','if(!verifyIndependentCasBundleBeforeImport(policy)){',1],
  ['async function pollIndependentJobs(){','if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return;',1]
 ];
 const imports=[...source.matchAll(/await import\(pathToFileURL\(path\.join\(control,\s*'tools\/independent-cas-(?:watchdog-runtime|writer-observation)\.mjs'\)\)\.href\)/g)];
 assert.equal(imports.length,6,'all fixed CAS dynamic imports must be covered');
 const starts=routes.map(([marker])=>{const i=source.indexOf(marker);assert.ok(i>=0,marker);assert.equal(source.indexOf(marker,i+marker.length),-1,marker);return i;});
 const covered=new Set();
 for(let i=0;i<routes.length;i++){
  const [marker,gate,count]=routes[i],begin=starts[i],end=starts[i+1]??source.length;
  const body=source.slice(begin,end),g=body.indexOf(gate);
  assert.ok(g>=0,marker+' gate missing');
  const local=imports.filter(m=>m.index>=begin&&m.index<end);
  assert.equal(local.length,count,marker);
  if(marker==='const writerCandidate=async()=>{')assert.ok(body.indexOf('auth.readWriterBundleLedgerCandidate({installed})')>g);
  if(marker==='async readAuthenticatedWriterBundleReceipt(q){')assert.ok(body.indexOf('await loadProtectedSharedOpsAuth()')>g);
  for(const m of local){assert.ok(m.index>begin+g,marker+' import before gate');covered.add(m.index);}
  if(marker.includes('pollIndependentCas()')||marker.includes('pollIndependentInstalledRecovery()')){
   const scope=body.indexOf("installed.independentCasPolicy?.scope!=='INDEPENDENT_CAS_READONLY_V1'");
   assert.ok(scope>=0&&scope<g,marker+' scope before gate');
  }
  if(marker.includes('pollIndependentCas()'))assert.match(body.slice(g,local[0].index-begin),/executionAuthorized:false[\s\S]*?return;/);
 }
 assert.equal(covered.size,imports.length);
});

const aclPaths=['E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog','E:/ZGmini/automation/pc-watchdog/independent-cas-receipts'];
const aclRows=()=>aclPaths.map(path=>({path,sddl:'O:S-1-5-18G:S-1-5-18D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)'}));
test('receipt ACL digest reads the complete fixed chain without writing',()=>{
 let called;
 const rows=aclRows();
 const result=readTrustedReceiptAclDigest({run:(exe,args,options)=>{
  called={exe,args,options};return JSON.stringify(rows);
 }});
 assert.equal(result.status,'OBSERVED');
 assert.match(result.sha256,/^[a-f0-9]{64}$/);
 assert.equal(called.exe,'C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe');
 assert.ok(called.args.includes('-NonInteractive'));
 assert.equal(called.options.windowsHide,true);
 assert.equal(called.options.timeout,10000);
 assert.match(called.args[3],/Get-Acl/);
 assert.match(called.args[3],/ReparsePoint/);
});
test('receipt ACL digest rejects missing path components and reparse paths',()=>{
 const short=aclRows().slice(0,3);
 assert.equal(readTrustedReceiptAclDigest({run:()=>JSON.stringify(short)}).status,'UNKNOWN');
 const alias=aclRows();alias[2].sddl='O:S-1-5-18';
 assert.equal(readTrustedReceiptAclDigest({run:()=>JSON.stringify(alias)}).status,'UNKNOWN');
});
test('receipt ACL digest fails closed when PowerShell or ACL read is unavailable',()=>{
 assert.equal(readTrustedReceiptAclDigest({run:()=>{throw Error('denied')}}).code,'RECEIPT_ACL_READ_UNAVAILABLE');
 assert.equal(readTrustedReceiptAclDigest({run:()=> 'not-json'}).status,'UNKNOWN');
});
test('installed CAS policy requires explicit trusted receipt ACL digest pin',async()=>{
 const policy=validPolicy();delete policy.receiptPathAclSha256;
 const result=await pollIndependentCasReadOnly({installed:validInstalled(policy)});
 assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
});
test('receipt ACL pin mismatch blocks before any receipt path access',()=>{
 let pathReads=0;
 assert.throws(()=>trustedReceiptDirectory(validPolicy(),{
  readAcl:()=>({status:'OBSERVED',sha256:'d'.repeat(64)}),
  io:{lstatSync(){pathReads++;return {isDirectory:()=>true,isSymbolicLink:()=>false}}}
 }),/RECEIPT_ACL_PIN_MISMATCH/);
 assert.equal(pathReads,0);
});
test('receipt directory requires every existing component and never creates them',()=>{
 const policy=validPolicy();let reads=0;
 const directory=trustedReceiptDirectory(policy,{
  readAcl:()=>({status:'OBSERVED',sha256:policy.receiptPathAclSha256}),
  io:{lstatSync(){reads++;return {isDirectory:()=>true,isSymbolicLink:()=>false}}}
 });
 assert.equal(directory,'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts');
 assert.equal(reads,4);
});
test('receipt directory rejects a reparse ancestor even with a matching ACL pin',()=>{
 const policy=validPolicy();let reads=0;
 assert.throws(()=>trustedReceiptDirectory(policy,{
  readAcl:()=>({status:'OBSERVED',sha256:policy.receiptPathAclSha256}),
  io:{lstatSync(){reads++;return {isDirectory:()=>true,isSymbolicLink:()=>reads===3}}}
 }),/RECEIPT_DIRECTORY_UNTRUSTED/);
 assert.equal(reads,3);
});
test('receipt directory is not implicitly created by the Watchdog runtime',()=>{
 const source=fs.readFileSync(new URL('../tools/independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/ensureTrustedIndependentCasDirectory|mkdirSync/);
 assert.match(source,/RECEIPT_ACL_PIN_MISMATCH/);
});

test('batch runtime reader retains multiple owner requests for per-Issue admission',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:viewer,body:'{}'};
 const result=readAuthenticatedIndependentCasRequests({run:fake([viewer,repo,[[issue,{...issue,number:5}]]])});
 assert.equal(result.status,'ADMITTED');
 assert.deepEqual(result.issues.map(x=>x.number),[4,5]);
 assert.equal(result.executionAuthorized,false);
});
test('batch runtime reader does not treat an invalid Issue as a global identity failure',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:viewer,body:'{}'};
 const result=readAuthenticatedIndependentCasRequests({run:fake([viewer,repo,[[issue,{...issue,number:5,user:{id:2,login:'other'}}]]])});
 assert.equal(result.status,'ADMITTED');
 assert.equal(result.issues.length,2);
});
test('batch runtime reader preserves authenticated repository fail-closed',()=>{
 const result=readAuthenticatedIndependentCasRequests({run:fake([{id:2,login:'other'},repo,[[]]])});
 assert.equal(result.code,'GITHUB_READER_IDENTITY_MISMATCH');
});

test('Writer terminal UNKNOWN without observation emits a bounded diagnostic',async()=>{
 const receipt={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:5091,
  status:'UNKNOWN',code:'OBSERVER_EXCEPTION',at:'2026-12-01T00:00:00.000Z',executionAuthorized:false};
 const calls=[];
 const run=(_bin,args)=>{calls.push(args);if(args.includes('--method'))return JSON.stringify({id:101});return JSON.stringify([[]]);};
 assert.equal(await publishIndependentWriterReceipt({receipt},{run}),'POSTED');
 assert.match(calls[1].find(x=>x.startsWith('body=')),/zgmini-independent-writer-diagnostic/);
 assert.match(calls[1].find(x=>x.startsWith('body=')),/OBSERVER_EXCEPTION/);
});
test('Writer terminal diagnostic reuses existing comment and never posts twice',async()=>{
 const receipt={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:5091,
  status:'BLOCKED',code:'RECEIPT_STORAGE_UNAVAILABLE',at:'2026-12-01T00:00:00.000Z',executionAuthorized:false};
 let posts=0;
 const run=(_bin,args)=>{if(args.includes('--method')){posts++;return JSON.stringify({id:102});}
  return JSON.stringify([[{user:{id:327938088},body:'<!-- zgmini-independent-writer-diagnostic:'+receipt.requestId+' -->'}]]);};
 assert.equal(await publishIndependentWriterReceipt({receipt},{run}),'EXISTING');
 assert.equal(posts,0);
});
test('GitHub publication outage returns UNVERIFIED without altering terminal receipt',async()=>{
 const receipt={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:5091,
  status:'UNKNOWN',code:'OBSERVER_EXCEPTION',at:'2026-12-01T00:00:00.000Z',executionAuthorized:false};
 const before=JSON.stringify(receipt);
 assert.equal(await publishIndependentWriterReceipt({receipt},{run:()=>{throw Error('offline');}}),'UNVERIFIED');
 assert.equal(JSON.stringify(receipt),before);
});

test('Watchdog batch status persistence retains per-request outcomes',()=>{
 const source=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 assert.match(source,/const batch=Array\.isArray\(result\.results\)/);
 assert.match(source,/requestResults:result\.results\.map/);
 assert.match(source,/rejectedRequests:result\.rejected/);
 assert.match(source,/publications:result\.publications/);
 assert.match(source,/reportTransfer=batch\?'BATCH_HANDLED':await publishIndependentWriterReceipt\(result\)/);
});

test('Writer publication gate binds exact Issue number and request identity',()=>{
 const requestId='12345678-1234-4234-8234-123456789abc';
 const issue={number:5091,body:JSON.stringify({operation:'writer-install-preimage-readonly',requestId})};
 const entry={issueNumber:5091,receipt:{issueNumber:5091,requestId}};
 assert.equal(matchingWriterReceiptIssue([issue],entry),issue);
 assert.equal(matchingWriterReceiptIssue([issue,{...issue}],entry),null);
 assert.equal(matchingWriterReceiptIssue([issue],{...entry,receipt:{...entry.receipt,requestId:'other'}}),null);
 assert.equal(matchingWriterReceiptIssue([issue],{...entry,receipt:{...entry.receipt,issueNumber:5092}}),null);
 assert.equal(matchingWriterReceiptIssue([{...issue,body:'{invalid'}],entry),null);
 assert.equal(matchingWriterReceiptIssue([{...issue,body:JSON.stringify({operation:'controller-b-policy-readonly',requestId})}],entry),null);
});

test('operation router isolates registered A readonly effects and denies unknown operations',()=>{
 assert.equal(independentCasObservationRoute('operating-policy-cas-readonly'),'CAS');
 assert.equal(independentCasObservationRoute('controller-b-policy-readonly'),'CONTROLLER_B');
 assert.equal(independentCasObservationRoute('writer-install-preimage-readonly'),'WRITER_INSTALL');
 assert.equal(independentCasObservationRoute('writer-bundle-refresh-preimage-readonly'),'WRITER_REFRESH');
 assert.equal(independentCasObservationRoute('unknown-operation'),null);
 assert.equal(independentCasObservationRoute(null),null);
});

// #5248: read-only verification failures must not be mistaken for effects with unknown outcome.
test('independent preflight retains fixed verification codes and redacts unexpected exceptions',async()=>{
 const {verifyIndependentPreflight}=await import('../tools/independent-cas-watchdog-runtime.mjs');
 for(const code of ["INDEPENDENT_RUNTIME_MANIFEST_PINS_INVALID","INDEPENDENT_RUNTIME_ROOT_UNTRUSTED","INDEPENDENT_RUNTIME_MANIFEST_UNTRUSTED","INDEPENDENT_RUNTIME_MANIFEST_CHANGED","INDEPENDENT_RUNTIME_MANIFEST_DIGEST_MISMATCH","INDEPENDENT_RUNTIME_MANIFEST_INVALID","INDEPENDENT_RUNTIME_MANIFEST_IDENTITY_MISMATCH","INDEPENDENT_EXECUTOR_PATH_ALIAS","INDEPENDENT_EXECUTOR_MANIFEST_INVALID","INDEPENDENT_EXECUTOR_PATH_INVALID","INDEPENDENT_EXECUTOR_BYTES_UNVERIFIED"])assert.deepEqual(verifyIndependentPreflight(()=>{throw Error(code)}),{ok:false,result:{status:'BLOCKED',code}});
 assert.deepEqual(verifyIndependentPreflight(()=>{throw Error('private path or token')}),{ok:false,result:{status:'BLOCKED',code:'INDEPENDENT_PREFLIGHT_EXCEPTION'}});
 assert.deepEqual(verifyIndependentPreflight(()=>42),{ok:true,value:42});
});

import {createControllerDiscovery,readGraphqlControllerInventory,readAuthenticatedFullInventory,readGraphqlFullInventoryAsync} from '../tools/independent-cas-watchdog-runtime.mjs';
const gqlOwner={__typename:'User',login:'ansqhd5774-Choi',databaseId:327938088};
const gqlNode=n=>({number:n,title:'pc-independent-job',state:'OPEN',body:'{}',author:gqlOwner,
 labels:{totalCount:1,pageInfo:{hasNextPage:false},nodes:[{name:'pc-independent'}]}});
const gqlPage=(nodes,total=nodes.length,next=false,cursor=null)=>({data:{viewer:gqlOwner,repository:{nameWithOwner:'ansqhd5774-Choi/zgmini-pc-control',databaseId:1442936296,isPrivate:false,owner:gqlOwner,
 issues:{totalCount:total,nodes,pageInfo:{hasNextPage:next,endCursor:cursor}}},rateLimit:{cost:1,remaining:4900,resetAt:'2026-12-10T14:00:00Z'}}});
test('Controller discovery uses two complete pages, preserves bodies and costs, no REST calls',()=>{
 const calls=[];
 const r=readGraphqlControllerInventory(args=>{calls.push(args);return calls.length===1?gqlPage([gqlNode(2)],2,true,'a'):gqlPage([gqlNode(1)],2);});
 assert.equal(r.points,2);assert.equal(r.requests,2);assert.deepEqual(r.issues.map(x=>x.number),[2,1]);assert.ok(calls.every(x=>x[0]==='graphql'));
 assert.ok(calls[1].includes('cursor=a'));assert.equal(r.issues[0].user.id,327938088);
});
test('Controller inventory malformed, identity or partial evidence cannot fall back',()=>{
 for(const [alter,code] of [
  [p=>({...p,errors:[{message:'partial'}]}),'CONTROLLER_DISCOVERY_UNVERIFIED'],
  [p=>{p.data.viewer={...gqlOwner,databaseId:2};return p;},'GITHUB_READER_IDENTITY_MISMATCH'],
  [p=>{p.data.repository.issues.totalCount=2;return p;},'GITHUB_ISSUE_INVENTORY_INCOMPLETE'],
  [p=>{p.data.repository.issues.nodes[0].labels.pageInfo.hasNextPage=true;return p;},'GITHUB_ISSUE_INVENTORY_INCOMPLETE']
 ]){let rest=0;const read=createControllerDiscovery(args=>{if(args[0]!=='graphql')rest++;return alter(gqlPage([gqlNode(1)]));});
 assert.throws(read,new RegExp(code));assert.equal(rest,0);}
});
test('Controller discovery transport outage permits fresh authenticated REST and returns to GraphQL',()=>{
 let time=0,g=0,r=0;const read=createControllerDiscovery(args=>{
  if(args[0]==='graphql'){if(++g===1)throw Object.assign(Error('transport'),{stderr:'gh: Bad Gateway (HTTP 502)'});return gqlPage([gqlNode(1)]);}
  r++;return args[0]==='user'?viewer:args[0]==='repos/ansqhd5774-Choi/zgmini-pc-control'?repo:[[]];
 },{now:()=>time});
 assert.equal(read().transport,'REST_FALLBACK');time=15000;assert.equal(read().transport,'REST_FALLBACK');time=60000;assert.equal(read().transport,'GRAPHQL');
 assert.deepEqual({g,r},{g:2,r:6});
});
test('Controller rate exhaustion defers only this discovery and never sends REST burst',()=>{
 let time=0,g=0,r=0;const read=createControllerDiscovery(args=>{if(args[0]==='graphql')g++;else r++;throw Object.assign(Error('rate'),{stderr:'gh: API rate limit exceeded (HTTP 403)'});},{now:()=>time});
 for(const at of [0,15000,30000,60000,179999,180000]){time=at;assert.throws(read,/CONTROLLER_DISCOVERY_RATE_LIMIT/);}
 assert.deepEqual({g,r},{g:3,r:0});
});

test('full inventory requires public repo, retains unlabelled and bot rows without authorizing bots',()=>{
 const bot={...gqlNode(2),author:{__typename:'Bot',login:'github-actions'},labels:{totalCount:0,pageInfo:{hasNextPage:false},nodes:[]}};
 const read=args=>{assert.ok(!args.find(x=>x.startsWith('query=')).includes('labels:["pc-independent"]'));return gqlPage([bot]);};
 const result=readGraphqlControllerInventory(read,{fullInventory:true});
 assert.equal(result.issues[0].user.id,null);assert.equal(result.issues[0].number,2);
 assert.throws(()=>readGraphqlControllerInventory(()=>{const p=gqlPage([bot]);p.data.repository.isPrivate=true;return p;},{fullInventory:true}),/GITHUB_READER_IDENTITY_MISMATCH/);
});
test('CAS rate deferral does not affect asynchronous full inventory',async()=>{
 let calls=0;
 const run=()=>{calls++;throw Object.assign(Error('rate'),{stderr:'gh: API rate limit exceeded (HTTP 403)'});};
 assert.throws(()=>readAuthenticatedFullInventory({run,lane:'cas'}),/CONTROLLER_DISCOVERY_RATE_LIMIT/);
 assert.deepEqual((await readGraphqlFullInventoryAsync(async()=>gqlPage([]))).issues,[]);
 assert.throws(()=>readAuthenticatedFullInventory({run,lane:'cas'}),/CONTROLLER_DISCOVERY_RATE_LIMIT/);
 assert.equal(calls,1);
});
test('async full inventory validates all pages and never accepts partial response',async()=>{
 let calls=0;
 const result=await readGraphqlFullInventoryAsync(async args=>{await Promise.resolve();calls++;return calls===1?gqlPage([gqlNode(2)],2,true,'a'):gqlPage([gqlNode(1)],2);});
 assert.equal(calls,2);assert.deepEqual(result.issues.map(x=>x.number),[2,1]);
 await assert.rejects(readGraphqlFullInventoryAsync(async()=>gqlPage([gqlNode(1)],2)),/GITHUB_ISSUE_INVENTORY_INCOMPLETE/);
});
test('full inventory malformed evidence does not fall back or admit partial pages',()=>{
 let calls=0;
 const read=createControllerDiscovery(()=>{calls++;return gqlPage([gqlNode(1)],2);},{fullInventory:true});
 assert.throws(read,/GITHUB_ISSUE_INVENTORY_INCOMPLETE/);assert.equal(calls,1);
});
