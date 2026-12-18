import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {observeMonitorRuntime,collectMonitorScope} from '../tools/7057-monitor-runtime.mjs';
import {readMonitorInventory} from '../tools/7057-monitor-inventory.mjs';
const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_INVENTORY_V1',complete:true,keys:[]}));
const expectedSha256=createHash('sha256').update(bytes).digest('hex');
const good={required:['requests','runs'],readPage:async(name,cursor)=>({cursor,nextCursor:null,ids:name==='requests'?[]:['1'],total:name==='requests'?0:1,evidenceComplete:true,terminalVerified:true}),readInventory:async()=>ledgerInput(),verifyReceipt:()=>true,readRequestIdentity:async issueId=>({issueId,requestId:'request-'+issueId,sourceSha:'a'.repeat(40)}),readCandidates:async()=>({complete:true,items:[]})};
test('complete empty candidate set',async()=>assert.equal((await observeMonitorRuntime(good)).observation,'NO_UPDATE'));
test('access failure',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async()=>{throw Error('denied')}})).reason,'COVERAGE_INCOMPLETE'));
test('missing terminal evidence',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async()=>({cursor:null,nextCursor:null,ids:['1'],total:1,evidenceComplete:true})})).reason,'COVERAGE_INCOMPLETE'));
test('count mismatch',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async()=>({cursor:null,nextCursor:null,ids:['1'],total:2,evidenceComplete:true,terminalVerified:true})})).reason,'COVERAGE_INCOMPLETE'));
test('cursor cycle',async()=>assert.equal((await collectMonitorScope('runs',async(n,cursor)=>({cursor,nextCursor:'x',ids:['1'],total:2,evidenceComplete:true}))).ok,false));
test('page bound',async()=>assert.equal((await collectMonitorScope('runs',async(n,cursor)=>({cursor,nextCursor:'x',ids:['1'],total:2,evidenceComplete:true}),1)).ok,false));
test('tampered inventory',async()=>assert.equal((await observeMonitorRuntime({...good,readInventory:async()=>({bytes,expectedSha256:'0'.repeat(64)})})).reason,'DEDUP_STATE_UNAVAILABLE'));
test('incomplete candidate scan',async()=>assert.equal((await observeMonitorRuntime({...good,readCandidates:async()=>({complete:false,items:[]})})).observation,'INCOMPLETE'));
test('snapshot re-read after restart',()=>assert.deepEqual(readMonitorInventory(Buffer.from(bytes),expectedSha256),readMonitorInventory(bytes,expectedSha256)));
test('two pages',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async(n,cursor)=>n==='requests'?({cursor,nextCursor:null,ids:[],total:0,evidenceComplete:true,terminalVerified:true}):({cursor,nextCursor:cursor===null?'next':null,ids:[cursor===null?'1':'2'],total:2,evidenceComplete:true,terminalVerified:cursor!==null})})).observation,'NO_UPDATE'));

test('omitted candidate cannot yield NO_UPDATE',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async(n,cursor)=>({cursor,nextCursor:null,ids:['1'],total:1,evidenceComplete:true,terminalVerified:true})})).reason,'CANDIDATE_SCOPE_MISMATCH'));
test('unobserved candidate rejected',async()=>assert.equal((await observeMonitorRuntime({...good,readCandidates:async()=>({complete:true,items:[{expectedExecution:{requestId:'unseen'}}]})})).reason,'CANDIDATE_SCOPE_MISMATCH'));

import {createMonitorGithubReader} from '../tools/7057-monitor-github.mjs';
const mockReader=(data,status=200)=>{const calls=[];const reader=createMonitorGithubReader({token:'fixture-token',fetchImpl:async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify(data),{status});}});return {reader,calls};};
test('transport GET only and fixed origin',async()=>{const {reader,calls}=mockReader({id:123});await reader.issue(123);assert.equal(calls[0].url,'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/123');assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.redirect,'error');});
test('transport rejects missing auth',()=>assert.throws(()=>createMonitorGithubReader({token:''}),/AUTH_REQUIRED/));
test('transport rejects foreign repository',async()=>{const {reader,calls}=mockReader({});await assert.rejects(reader.repositoryIdentity('other/repo'),/REPOSITORY_DENIED/);assert.equal(calls.length,0);});
test('transport rejects HTTP failure without retry',async()=>{const {reader,calls}=mockReader({},403);await assert.rejects(reader.issue(1),/GITHUB_HTTP_403/);assert.equal(calls.length,1);});
test('transport requires pinned file ref',async()=>{const {reader,calls}=mockReader({});await assert.rejects(reader.file('ansqhd5774-Choi/zgmini-private-results','a.json','main'),/FILE_IDENTITY/);assert.equal(calls.length,0);});
test('transport reads exact file bytes',async()=>{const {reader}=mockReader({type:'file',path:'a.json',encoding:'base64',content:'YWJj',size:3,sha:'a'.repeat(40)});assert.equal((await reader.file('ansqhd5774-Choi/zgmini-private-results','a.json','b'.repeat(40))).bytes.toString(),'abc');});
test('transport rejects incorrect byte size',async()=>{const {reader}=mockReader({type:'file',path:'a.json',encoding:'base64',content:'YWJj',size:4,sha:'a'.repeat(40)});await assert.rejects(reader.file('ansqhd5774-Choi/zgmini-private-results','a.json','b'.repeat(40)),/FILE_BYTES/);});

test('run pagination terminal count verified',async()=>{const {reader}=mockReader({total_count:1,workflow_runs:[{id:123}]});assert.deepEqual(await reader.runPage(null),{cursor:null,nextCursor:null,ids:['123'],total:1,evidenceComplete:true,terminalVerified:true});});
test('run pagination missing page not terminal verified',async()=>{const {reader}=mockReader({total_count:2,workflow_runs:[{id:123}]});assert.equal((await reader.runPage(null)).terminalVerified,false);});
test('run pagination next link validated',async()=>{const reader=createMonitorGithubReader({token:'fixture',fetchImpl:async()=>new Response(JSON.stringify({total_count:101,workflow_runs:Array.from({length:100},(_,i)=>({id:i+1}))}),{headers:{link:'<https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/runs?per_page=100&page=2>; rel="next"'}})});assert.equal((await reader.runPage(null)).nextCursor,'2');});
test('run pagination foreign link rejected',async()=>{const reader=createMonitorGithubReader({token:'fixture',fetchImpl:async()=>new Response(JSON.stringify({total_count:2,workflow_runs:[{id:1}]}),{headers:{link:'<https://example.com/?per_page=100&page=2>; rel="next"'}})});await assert.rejects(reader.runPage(null),/PAGE_LINK/);});
test('run pagination rejects absent total',async()=>{const {reader}=mockReader({workflow_runs:[]});await assert.rejects(reader.runPage(null),/PAGE_RESPONSE/);});

test('inventory uses fixed private path and pinned ref',async()=>{const {reader,calls}=mockReader({type:'file',path:'monitor/7057/inventory.json',encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:'a'.repeat(40)});const snapshot=await reader.inventorySnapshot('b'.repeat(40),expectedSha256);assert.equal(readMonitorInventory(snapshot.bytes,snapshot.expectedSha256).durableVerified,true);assert.equal(calls[0].url,'https://api.github.com/repos/ansqhd5774-Choi/zgmini-private-results/contents/monitor/7057/inventory.json?ref='+'b'.repeat(40));});
test('inventory rejects missing trusted digest before fetch',async()=>{const {reader,calls}=mockReader({});await assert.rejects(reader.inventorySnapshot('b'.repeat(40)),/INVENTORY_DIGEST/);assert.equal(calls.length,0);});

test('candidate cannot suppress unverified result by declaring newResult false',async()=>{
 const result=await observeMonitorRuntime({...good,readPage:async(n,cursor)=>({cursor,nextCursor:null,ids:['1'],total:1,evidenceComplete:true,terminalVerified:true}),readCandidates:async()=>({complete:true,items:[{expectedExecution:{requestId:'request-1',sourceSha:'a'.repeat(40)},newResult:false,executionStatus:'PASS'}]})});
 assert.equal(result.observation,'INCOMPLETE');
 assert.equal(result.candidates.length,1);
 assert.equal(result.candidates[0].observation,'INCOMPLETE');
});

const searchWindow=['2026-12-17T00:00:00Z','2026-12-18T00:00:00Z'];
test('indexed issue discovery never proves complete coverage',async()=>{const {reader}=mockReader({total_count:1,incomplete_results:false,items:[{number:8048,repository_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control'}]});const p=await reader.requestSearchPage(null,...searchWindow);assert.deepEqual(p.ids,['8048']);assert.equal(p.terminalVerified,true);assert.equal(p.evidenceComplete,false);});
test('issue search rejects incomplete index response',async()=>{const {reader}=mockReader({total_count:0,incomplete_results:true,items:[]});await assert.rejects(reader.requestSearchPage(null,...searchWindow),/SEARCH_INCOMPLETE/);});
test('issue search rejects results beyond search cap',async()=>{const {reader}=mockReader({total_count:1001,incomplete_results:false,items:[]});await assert.rejects(reader.requestSearchPage(null,...searchWindow),/SEARCH_INCOMPLETE/);});
test('issue search rejects foreign issue identity',async()=>{const {reader}=mockReader({total_count:1,incomplete_results:false,items:[{number:1,repository_url:'https://api.github.com/repos/other/repo'}]});await assert.rejects(reader.requestSearchPage(null,...searchWindow),/ISSUE_IDENTITY/);});

import {reconcileRequestScope} from '../tools/7057-monitor-inventory.mjs';
test('request scope requires independent authenticated inventory',()=>assert.equal(reconcileRequestScope(['8048'],{complete:true,ids:['8048']}).complete,false));
test('request scope rejects missing or extra issue',()=>{const a={complete:true,authenticated:true,ids:['8048','8049']};assert.equal(reconcileRequestScope(['8048'],a).complete,false);assert.equal(reconcileRequestScope(['8048','8050'],a).complete,false);});
test('request scope exact set match',()=>assert.deepEqual(reconcileRequestScope(['8049','8048'],{complete:true,authenticated:true,ids:['8048','8049']}),{complete:true,ids:['8049','8048']}));
test('request scope rejects duplicates',()=>assert.equal(reconcileRequestScope(['8048','8048'],{complete:true,authenticated:true,ids:['8048','8048']}).complete,false));

import {planMonitorLedgerAppend} from '../tools/7057-monitor-ledger-plan.mjs';
const ledgerRecord={key:'request-1/'+'a'.repeat(40)+'/'+'b'.repeat(64),issueNumber:8048,runId:50302696333,receiptId:'fixture-notification-1',notificationStatus:'DELIVERED',deliveredAt:'2026-12-18T00:00:00Z'};
function ledgerInput(records=[]){const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_LEDGER_V2',records}));return {bytes,expectedSha256:createHash('sha256').update(bytes).digest('hex'),blobSha:'c'.repeat(40),record:ledgerRecord,verifyReceipt:()=>true};}
test('ledger append plans CAS without writing',()=>{const p=planMonitorLedgerAppend(ledgerInput());assert.equal(p.status,'PLANNED');assert.equal(p.expectedBlobSha,'c'.repeat(40));assert.deepEqual(JSON.parse(p.bytes).records,[ledgerRecord]);});
test('ledger append rejects unverified receipt',()=>assert.equal(planMonitorLedgerAppend({...ledgerInput(),verifyReceipt:()=>false}).code,'RECEIPT_UNVERIFIED'));
test('ledger restart recognizes recorded receipt',()=>assert.equal(planMonitorLedgerAppend(ledgerInput([ledgerRecord])).status,'UNCHANGED'));
test('ledger conflicting proposal hash blocked',()=>assert.equal(planMonitorLedgerAppend({...ledgerInput([ledgerRecord]),record:{...ledgerRecord,key:'request-1/'+'a'.repeat(40)+'/'+'d'.repeat(64)}}).code,'LEDGER_CONFLICT'));
test('ledger rejects tampered snapshot',()=>assert.equal(planMonitorLedgerAppend({...ledgerInput(),expectedSha256:'0'.repeat(64)}).code,'SNAPSHOT_INVALID'));

import {readVerifiedMonitorLedger} from '../tools/7057-monitor-ledger-plan.mjs';
test('V2 projection recognizes confirmed receipt after restart',()=>{const p=planMonitorLedgerAppend(ledgerInput());assert.deepEqual(readVerifiedMonitorLedger({bytes:Buffer.from(p.bytes),expectedSha256:p.sha256,verifyReceipt:()=>true}),{complete:true,durableVerified:true,keys:[ledgerRecord.key]});});
test('V2 projection rejects unverified receipt',()=>assert.equal(readVerifiedMonitorLedger({...ledgerInput([ledgerRecord]),verifyReceipt:()=>false}).durableVerified,false));
test('runtime consumes V2 snapshot with verifier',async()=>{const snapshot=ledgerInput([ledgerRecord]);assert.equal((await observeMonitorRuntime({...good,readInventory:async()=>snapshot,verifyReceipt:()=>true})).observation,'NO_UPDATE');});
test('runtime blocks V2 snapshot without verified receipt',async()=>assert.equal((await observeMonitorRuntime({...good,readInventory:async()=>ledgerInput([ledgerRecord]),verifyReceipt:()=>false})).reason,'DEDUP_STATE_UNAVAILABLE'));

import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('fixture ledger sequential CAS readback and fresh snapshot projection',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'monitor-7057-'));
 try{
  const file=join(dir,'ledger.json');
  const initial=ledgerInput();
  writeFileSync(file,initial.bytes);
  const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\\0'.replace('\\0','\0'))).update(b).digest('hex');
  const snapshot=()=>{const bytes=readFileSync(file);return {bytes,expectedSha256:createHash('sha256').update(bytes).digest('hex'),blobSha:blob(bytes),record:ledgerRecord,verifyReceipt:r=>r.receiptId===ledgerRecord.receiptId};};
  const first=snapshot(), plan=planMonitorLedgerAppend(first);
  assert.equal(plan.status,'PLANNED');
  const fixtureCAS=p=>{if(blob(readFileSync(file))!==p.expectedBlobSha)return false;writeFileSync(file,p.bytes);return true;};
  assert.equal(fixtureCAS(plan),true);
  assert.equal(fixtureCAS(plan),false);
  const fresh=snapshot();
  assert.equal(fresh.expectedSha256,plan.sha256);
  assert.equal(planMonitorLedgerAppend(fresh).status,'UNCHANGED');
  assert.deepEqual(readVerifiedMonitorLedger(fresh).keys,[ledgerRecord.key]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import {spawnSync} from 'node:child_process';
test('fixture ledger survives independent Node process readback',()=>{
 const dir=mkdtempSync(join(tmpdir(),'monitor-7057-restart-'));
 try{
  const file=join(dir,'ledger.json'),plan=planMonitorLedgerAppend(ledgerInput());
  assert.equal(plan.status,'PLANNED');writeFileSync(file,plan.bytes);
  const moduleUrl=new URL('../tools/7057-monitor-ledger-plan.mjs',import.meta.url).href;
  const script=`import {readFileSync} from 'node:fs'; import {readVerifiedMonitorLedger} from ${JSON.stringify(moduleUrl)}; const [file,digest,receipt]=process.argv.slice(1); const result=readVerifiedMonitorLedger({bytes:readFileSync(file),expectedSha256:digest,verifyReceipt:r=>r.receiptId===receipt}); console.log(JSON.stringify(result));`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',script,file,plan.sha256,ledgerRecord.receiptId],{encoding:'utf8',timeout:10000});
  assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),{complete:true,durableVerified:true,keys:[ledgerRecord.key]});
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import {spawn} from 'node:child_process';
test('fixture competing processes reject stale CAS under exclusive lock',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'monitor-7057-race-'));
 try{
  const file=join(dir,'ledger.json'),lock=join(dir,'ledger.lock'),initial=ledgerInput();
  writeFileSync(file,initial.bytes);
  const expected=createHash('sha256').update(initial.bytes).digest('hex');
  const plan=planMonitorLedgerAppend(initial);assert.equal(plan.status,'PLANNED');
  const script=`import {openSync,closeSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';import {createHash} from 'node:crypto';const [file,lock,expected,next]=process.argv.slice(1);let fd;try{fd=openSync(lock,'wx');}catch(e){if(e.code!=='EEXIST')throw e;console.log('CONFLICT');process.exit(0);}try{if(createHash('sha256').update(readFileSync(file)).digest('hex')!==expected){console.log('CONFLICT');}else{writeFileSync(file,Buffer.from(next,'base64'));console.log('WRITTEN');}}finally{closeSync(fd);unlinkSync(lock);}`;
  const run=()=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,['--input-type=module','-e',script,file,lock,expected,plan.bytes.toString('base64')],{timeout:10000});let out='',err='';child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);child.on('error',reject);child.on('close',code=>code===0?resolve(out.trim()):reject(Error(err||String(code))));});
  const outcomes=await Promise.allSettled([run(),run()]);
  assert.deepEqual(outcomes.map(x=>{assert.equal(x.status,'fulfilled');return x.value;}).sort(),['CONFLICT','WRITTEN']);
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),plan.sha256);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('runtime rejects V1 even with verifier',async()=>assert.equal((await observeMonitorRuntime({...good,readInventory:async()=>({bytes,expectedSha256})})).reason,'DEDUP_STATE_UNAVAILABLE'));
test('runtime rejects missing receipt verifier',async()=>assert.equal((await observeMonitorRuntime({...good,verifyReceipt:undefined})).reason,'DEDUP_STATE_UNAVAILABLE'));
test('runtime rejects mismatched issue mapping',async()=>assert.equal((await observeMonitorRuntime({...good,readPage:async(n,cursor)=>({cursor,nextCursor:null,ids:['8048'],total:1,evidenceComplete:true,terminalVerified:true}),readRequestIdentity:async()=>({issueId:'8049',requestId:'request-1'})})).reason,'REQUEST_IDENTITY_UNVERIFIED'));

const requestFixture={number:8048,repository_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control',title:'pc-job',labels:[{name:'pc-job'}],body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId:'pc-7057-8048-timing-20261218-01',sourceSha:'9b057b09e95251324d134f630a6c5c118fce4184',operation:'cline-development-proposal'})};
test('GitHub request identity maps issue number to original request body',async()=>{const {reader}=mockReader(requestFixture);assert.deepEqual(await reader.requestIdentity('8048'),{issueId:'8048',requestId:'pc-7057-8048-timing-20261218-01',sourceSha:'9b057b09e95251324d134f630a6c5c118fce4184',operation:'cline-development-proposal'});});
test('GitHub request identity rejects wrong issue or repository',async()=>{for(const change of [{number:8049},{repository_url:'https://api.github.com/repos/other/repo'},{pull_request:{}},{labels:[]}]){const {reader}=mockReader({...requestFixture,...change});await assert.rejects(reader.requestIdentity('8048'),/REQUEST_IDENTITY/);}});
test('GitHub request identity rejects malformed request body',async()=>{const {reader}=mockReader({...requestFixture,body:'{}'});await assert.rejects(reader.requestIdentity('8048'),/REQUEST_BODY/);});
test('runtime uses GitHub issue identity adapter',async()=>{const {reader}=mockReader(requestFixture);const result=await observeMonitorRuntime({...good,readPage:async(n,cursor)=>({cursor,nextCursor:null,ids:['8048'],total:1,evidenceComplete:true,terminalVerified:true}),readRequestIdentity:id=>reader.requestIdentity(id),readCandidates:async()=>({complete:true,items:[{expectedExecution:{requestId:'pc-7057-8048-timing-20261218-01',sourceSha:'9b057b09e95251324d134f630a6c5c118fce4184'}}]})});assert.equal(result.candidates.length,1);assert.equal(result.candidates[0].requestId,'pc-7057-8048-timing-20261218-01');assert.equal(result.observation,'INCOMPLETE');});

test('runtime rejects candidate source SHA different from original issue',async()=>{const {reader}=mockReader(requestFixture);const result=await observeMonitorRuntime({...good,readPage:async(n,cursor)=>({cursor,nextCursor:null,ids:['8048'],total:1,evidenceComplete:true,terminalVerified:true}),readRequestIdentity:id=>reader.requestIdentity(id),readCandidates:async()=>({complete:true,items:[{expectedExecution:{requestId:'pc-7057-8048-timing-20261218-01',sourceSha:'f'.repeat(40)}}]})});assert.equal(result.reason,'REQUEST_SOURCE_MISMATCH');});

import {observeGithubMonitorRuntime} from '../tools/7057-monitor-runtime.mjs';
const snapControl='ansqhd5774-Choi/zgmini-pc-control',snapPrivate='ansqhd5774-Choi/zgmini-private-results';
function snapshotRuntimeFixture(){
 let count=0;const calls=[];
 const reader={repositorySnapshot:async()=>{count++;return {[snapControl]:'a'.repeat(40),[snapPrivate]:String(count).repeat(40)};},snapshotFile:async(s,repo,path)=>{calls.push({s,repo,path});return {revision:s[repo],bytes:Buffer.from('{}')};},requestIdentity:good.readRequestIdentity};
 return {reader,calls,count:()=>count};
}
test('runtime shares one repository snapshot per cycle and refreshes next cycle',async()=>{
 const f=snapshotRuntimeFixture();
 const opts={...good,reader:f.reader,readCandidates:async(_,ctx)=>{assert.ok(Object.isFrozen(ctx.revisions));await ctx.readFile(snapControl,'report.json');await ctx.readFile(snapPrivate,'proposal.json');return {complete:true,items:[]};}};
 const first=await observeGithubMonitorRuntime(opts),second=await observeGithubMonitorRuntime(opts);
 assert.equal(first.observation,'NO_UPDATE');assert.equal(second.observation,'NO_UPDATE');assert.equal(f.count(),2);assert.equal(first.revisions[snapPrivate],'1'.repeat(40));assert.equal(second.revisions[snapPrivate],'2'.repeat(40));assert.equal(f.calls[0].s,f.calls[1].s);
});
test('runtime snapshot failure stops all candidate and ledger reads',async()=>{
 const f=snapshotRuntimeFixture();let reads=0;f.reader.repositorySnapshot=async()=>{throw Error('denied');};
 const result=await observeGithubMonitorRuntime({...good,reader:f.reader,readInventory:async()=>{reads++;},readCandidates:async()=>{reads++;}});
 assert.equal(result.reason,'REPOSITORY_SNAPSHOT_UNAVAILABLE');assert.equal(reads,0);
});
test('runtime rejects missing private snapshot',async()=>{
 const f=snapshotRuntimeFixture();f.reader.repositorySnapshot=async()=>({[snapControl]:'a'.repeat(40)});
 assert.equal((await observeGithubMonitorRuntime({...good,reader:f.reader})).reason,'REPOSITORY_SNAPSHOT_UNAVAILABLE');
});
test('runtime rejects file revision mismatch',async()=>{
 const f=snapshotRuntimeFixture();f.reader.snapshotFile=async()=>({revision:'f'.repeat(40)});
 const result=await observeGithubMonitorRuntime({...good,reader:f.reader,readCandidates:async(_,ctx)=>{await ctx.readFile(snapPrivate,'proposal.json');return {complete:true,items:[]};}});
 assert.equal(result.reason,'TRANSPORT_OR_EVIDENCE_FAILED');
});
test('runtime keeps historical ledger read independent of new snapshot',async()=>{
 const f=snapshotRuntimeFixture();let args;
 const result=await observeGithubMonitorRuntime({...good,reader:f.reader,readInventory:async(...a)=>{args=a;return ledgerInput();}});
 assert.equal(result.observation,'NO_UPDATE');assert.deepEqual(args,[]);
});
