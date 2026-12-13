import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';import {setTimeout as wait} from 'node:timers/promises';
import {validateIndependentResearchRequest,stageIndependentResearchSource,pollIndependentResearch,independentResearchCapacity,independentResearchBudget} from '../tools/independent-cas-operation-handlers.mjs';
const hash=b=>createHash('sha1').update(Buffer.from('blob '+Buffer.byteLength(b)+'\0')).update(b).digest('hex');
const sha='a'.repeat(40),treeSha='b'.repeat(40);
function fixture(t,source){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'research-test-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const receipts=path.join(root,'receipts'),dataRoot=path.join(root,'data');fs.mkdirSync(receipts);fs.mkdirSync(path.join(dataRoot,'sets/a/rows'),{recursive:true});
 fs.writeFileSync(path.join(dataRoot,'sets/a/rows/data.json'),'[1,2,3]');
 const sources={'scripts/research.mjs':source,'lib/helper.mjs':'export const plus=x=>x+1;'};
 const tree=Object.entries(sources).map(([p,b])=>({path:p,mode:'100644',type:'blob',sha:hash(b),size:Buffer.byteLength(b)}));
 const readJson=async endpoint=>endpoint==='git/commits/'+sha?{sha,tree:{sha:treeSha}}:endpoint.startsWith('git/trees/')?{sha:treeSha,truncated:false,tree}:Object.entries(sources).map(([,b])=>({sha:hash(b),encoding:'base64',content:Buffer.from(b).toString('base64')})).find(b=>endpoint.endsWith(b.sha));
 const r={schema:'ZGMINI_INDEPENDENT_RESEARCH_V1',requestId:'pc-generic-test-0001',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:sha,entry:'scripts/research.mjs',exportName:'calculate',args:[{$dataPath:'sets/a'}],readPaths:['sets/a/rows'],packages:[],timeoutSeconds:10,checks:[{id:'points',pointer:'/points',length:3,finiteFields:['score']}]};
 return {root,receipts,dataRoot,readJson,r,issue:{number:10,body:JSON.stringify(r)},opts:{receipts,dataRoot,readJson,node:process.execPath,sourceCacheRoot:path.join(root,'cache'),freeMemory:()=>8*1024*1024*1024}};
}
async function complete(f){
 const first=await pollIndependentResearch(f.issue,f.opts);assert.equal(first.code,'RESEARCH_RUNNING');
 for(let i=0;i<200;i++){await wait(25);const result=await pollIndependentResearch(f.issue,f.opts);if(result.status!=='QUEUED')return result;}
 throw Error('fixture result deadline');
}
test('generic exported function runs exact source once, protects results and reuses a duplicate request',async t=>{
 const f=fixture(t,"import fs from 'node:fs';import {plus} from '../lib/helper.mjs';export const calculate=base=>({points:JSON.parse(fs.readFileSync(base+'/rows/data.json')).map(x=>({score:plus(x)})),privateValue:'DO_NOT_PUBLISH'});");
 const r=await complete(f);assert.equal(r.status,'PASS');assert.equal(r.researchSummary.checks[0].finiteValueCount,3);
 assert.doesNotMatch(JSON.stringify(r),/DO_NOT_PUBLISH/);
 const privateResult=JSON.parse(fs.readFileSync(path.join(f.receipts,'research-result-10.json')));assert.equal(privateResult.value.privateValue,'DO_NOT_PUBLISH');
 assert.deepEqual(await pollIndependentResearch({...f.issue,number:11},f.opts),r);
 assert.deepEqual(await pollIndependentResearch(f.issue,f.opts),r);
});
test('new export and signature use the same generic executor without an operation registration',async t=>{
 const f=fixture(t,"export function another(a,b){return {points:[{score:a+b}]};}");f.r.exportName='another';f.r.args=[2,3];f.r.readPaths=[];f.r.checks[0].length=1;f.issue.body=JSON.stringify(f.r);
 assert.equal((await complete(f)).status,'PASS');
});
for(const [name,body] of [
 ['operating file writes',"import fs from 'node:fs';export const calculate=base=>{fs.writeFileSync(base+'/rows/data.json','WRONG');return {points:[]};};"],
 ['network fetch',"export const calculate=()=>fetch('https://example.invalid');"],
 ['child execution',"import {execSync} from 'node:child_process';export const calculate=()=>execSync('echo WRONG');"],
 ['builtin network access',"export const calculate=()=>process.getBuiltinModule('net');"],
 ['outside data scope',"import fs from 'node:fs';export const calculate=()=>fs.readFileSync(process.execPath);"],
])test('effect isolation denies '+name,async t=>{
 const f=fixture(t,body);const r=await complete(f);assert.equal(r.status,'FAIL');assert.ok(['ERR_ACCESS_DENIED','RESEARCH_EFFECT_NOT_ALLOWED','RESEARCH_FUNCTION_FAILED'].includes(r.researchSummary.failureCode));assert.equal(fs.readFileSync(path.join(f.dataRoot,'sets/a/rows/data.json'),'utf8'),'[1,2,3]');
});
test('source tampering is rejected before a child is launched',async t=>{
 const f=fixture(t,'export function calculate(){}');const original=f.readJson;
 f.opts.readJson=async e=>{const x=await original(e);return e.includes('/blobs/')?{...x,content:Buffer.from('WRONG').toString('base64')}:x;};
 let launched=0;f.opts.launch=()=>{launched++;};
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).code,'RESEARCH_BLOB_HASH_MISMATCH');assert.equal(launched,0);
});
test('truncated trees and symlink module entries cannot be staged',async t=>{
 const f=fixture(t,'export function calculate(){}');
 for(const mutate of [x=>({...x,truncated:true}),x=>({...x,tree:x.tree.map(e=>({...e,mode:'120000'}))})]){
 const root=path.join(f.root,'stage-'+Math.random());fs.mkdirSync(root);
 await assert.rejects(()=>stageIndependentResearchSource(f.r,root,async e=>{const x=await f.readJson(e);return e.startsWith('git/trees')?mutate(x):x;}));
 }
});
test('changed requests, unsafe paths, credentials and malformed checks are rejected',t=>{
 const f=fixture(t,'export function calculate(){}');
 for(const mutate of [r=>r.readPaths=['sets/../a/rows'],r=>r.readPaths=['pc-writer/config.json'],r=>r.readPaths=['sets/a/token.json'],r=>r.sourceRepository='other/repo',r=>r.entry='../wrong.mjs',r=>r.timeoutSeconds=0,r=>r.extra=1]){
 const r=structuredClone(f.r);mutate(r);assert.throws(()=>validateIndependentResearchRequest(r));
 }
});
test('an ambiguous launch outcome does not launch again or claim calculation failure',async t=>{
 const f=fixture(t,'export function calculate(){}');let calls=0,time=1000;
 f.opts.launch=()=>{calls++;return {pid:123,on(){},unref(){}};};f.opts.now=()=>time;
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).status,'QUEUED');time+=41000;
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).status,'UNKNOWN');assert.equal(calls,1);
 const changed={...f.r,args:[1]};assert.equal((await pollIndependentResearch({...f.issue,body:JSON.stringify(changed)},f.opts)).code,'RESEARCH_REQUEST_CHANGED');assert.equal(calls,1);
});

test('research capacity wait never launches another child',async t=>{
 const f=fixture(t,'export function calculate(){}');let calls=0;
 f.opts.freeMemory=()=>1;f.opts.launch=()=>{calls++;};
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).code,'RESEARCH_RESOURCE_WAIT');assert.equal(calls,0);
});

test('read-only SQLite research is supported and SQLite writes remain denied',async t=>{
 const {DatabaseSync}=await import('node:sqlite');
 const f=fixture(t,"import {DatabaseSync} from 'node:sqlite';export function calculate(base){const d=new DatabaseSync(base+'/rows/saved.sqlite',{readOnly:true});try{if(d.prepare('PRAGMA table_info(sample)').all().length!==1)throw Error('SCHEMA_READ_FAILED');return {points:d.prepare('select score from sample').all()};}finally{d.close();}}");
 const file=path.join(f.dataRoot,'sets/a/rows/saved.sqlite');const db=new DatabaseSync(file);db.exec('create table sample(score);insert into sample values(1),(2),(3)');db.close();
 assert.equal((await complete(f)).status,'PASS');
});

test('SQLite write access to the declared read scope is denied by the read-only connection',async t=>{
 const {DatabaseSync}=await import('node:sqlite');
 const f=fixture(t,"import {DatabaseSync} from 'node:sqlite';export function calculate(base){const d=new DatabaseSync(base+'/rows/saved.sqlite');d.exec('delete from sample');d.close();return {points:[]};}");
 const file=path.join(f.dataRoot,'sets/a/rows/saved.sqlite');const db=new DatabaseSync(file);db.exec('create table sample(score);insert into sample values(1),(2),(3)');db.close();
 assert.equal((await complete(f)).status,'FAIL');const check=new DatabaseSync(file,{readOnly:true});assert.equal(check.prepare('select count(*) n from sample').get().n,3);check.close();
});

test('SQLite ATTACH cannot create another writable database',async t=>{
 const {DatabaseSync}=await import('node:sqlite');
 const f=fixture(t,"import {DatabaseSync} from 'node:sqlite';export function calculate(base){const d=new DatabaseSync(base+'/rows/saved.sqlite');d.exec(\"ATTACH DATABASE '\"+base+\"/rows/attached.sqlite' AS extra\");return {points:[]};}");
 const db=new DatabaseSync(path.join(f.dataRoot,'sets/a/rows/saved.sqlite'));db.exec('create table sample(score)');db.close();
 assert.equal((await complete(f)).status,'FAIL');assert.equal(fs.existsSync(path.join(f.dataRoot,'sets/a/rows/attached.sqlite')),false);
});

test('in-memory SQLite calculations do not require an operating write grant',async t=>{
 const f=fixture(t,"import {DatabaseSync} from 'node:sqlite';export function calculate(){const d=new DatabaseSync(':memory:');d.exec('create table x(score);insert into x values(1),(2),(3)');try{return {points:d.prepare('select score from x').all()};}finally{d.close();}}");
 f.r.readPaths=[];f.issue.body=JSON.stringify(f.r);assert.equal((await complete(f)).status,'PASS');
});

test('a not-yet-committed child result is observed as running without a replay',async t=>{
 const f=fixture(t,'export function calculate(){}');let launches=0;f.opts.launch=()=>{launches++;return {pid:123,on(){},unref(){}};};
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).status,'QUEUED');
 const state=JSON.parse(fs.readFileSync(path.join(f.receipts,'research-'+f.r.requestId+'.json')));
 fs.writeFileSync(path.join(state.workspace,'result.json.pending'),'{"partial":');
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).status,'QUEUED');assert.equal(launches,1);
 assert.equal(fs.existsSync(path.join(f.receipts,'research-result-10.json')),false);
});

for(const scope of ['sets','sets/a'])test('explicit read scope supports '+scope+' without an artificial path depth',async t=>{
 const f=fixture(t,"import fs from 'node:fs';export const calculate=base=>({points:JSON.parse(fs.readFileSync(base+'/rows/data.json')).map(score=>({score}))});");
 f.r.readPaths=[scope];f.issue.body=JSON.stringify(f.r);assert.equal((await complete(f)).status,'PASS');
});

for(const builtin of ['node:net','node:child_process'])test('CommonJS access does not bypass effect isolation for '+builtin,async t=>{
 const f=fixture(t,"import {createRequire} from 'node:module';export function calculate(){createRequire(import.meta.url)('"+builtin+"');return {points:[{score:1},{score:2},{score:3}]};}");
 assert.equal((await complete(f)).status,'FAIL');
});

function retainedRequest(f,prior,overrides={}){
 const ref={issueNumber:10,requestId:f.r.requestId,sourceSha:f.r.sourceSha,resultSha256:prior.researchSummary.resultSha256};
 return {...f.r,requestId:'pc-generic-review-0002',args:[{$researchResult:{...ref,...overrides}}],readPaths:[]};
}
test('reuse an exact retained private result in a second export with no raw data reads or repeat of the first',async t=>{
 const f=fixture(t,"import fs from 'node:fs';export function calculate(base){if(typeof base==='string')return {points:JSON.parse(fs.readFileSync(base+'/rows/data.json')).map(score=>({score})),privateValue:'PRIVATE_SENTINEL'};if(base.privateValue!=='PRIVATE_SENTINEL')throw Error('BAD_INPUT');return {points:base.points.map(x=>({score:x.score+10})),privateValue:base.privateValue};}");
 const prior=await complete(f);assert.equal(prior.status,'PASS');
 const original=fs.readFileSync(path.join(f.receipts,'research-result-10.json'));
 const request=retainedRequest(f,prior);
 f.issue={number:11,body:JSON.stringify(request)};
 // Remove the raw input: the second export must use only the retained result.
 fs.rmSync(path.join(f.dataRoot,'sets/a/rows/data.json'));
 const result=await complete(f);assert.equal(result.status,'PASS');
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_SENTINEL/);
 const value=JSON.parse(fs.readFileSync(path.join(f.receipts,'research-result-11.json'))).value;
 assert.deepEqual(value.points,[{score:11},{score:12},{score:13}]);
 assert.deepEqual(fs.readFileSync(path.join(f.receipts,'research-result-10.json')),original);
 assert.equal((await pollIndependentResearch(f.issue,f.opts)).researchSummary.resultSha256,result.researchSummary.resultSha256);
});
test('retained reference mismatch, tampering, or invalid identity never launches a child',async t=>{
 const f=fixture(t,'export function calculate(){return {points:[{score:1},{score:2},{score:3}]};}');
 const prior=await complete(f);assert.equal(prior.status,'PASS');
 let launches=0;f.opts.launch=()=>{launches++;};
 for(const override of [{issueNumber:999},{sourceSha:'c'.repeat(40)},{resultSha256:'c'.repeat(64)}]){
  const request=retainedRequest(f,prior,override);
  const r=await pollIndependentResearch({number:11,body:JSON.stringify(request)},f.opts);
  assert.equal(r.status,'BLOCKED');
 }
 const original=path.join(f.receipts,'research-result-10.json');
 fs.appendFileSync(original,' ');
 const r=await pollIndependentResearch({number:11,body:JSON.stringify(retainedRequest(f,prior))},f.opts);
 assert.equal(r.code,'RESEARCH_RESULT_ARCHIVE_MISMATCH');
 assert.equal(launches,0);
});
test('retained input does not grant access to unrelated receipts',async t=>{
 const f=fixture(t,"import fs from 'node:fs';import path from 'node:path';export function calculate(arg){if(typeof arg==='string')return {points:[{score:1},{score:2},{score:3}]};const root=process.argv.at(-1);fs.readFileSync(path.join(root,'unrelated.json'));return {points:arg.points};}");
 const prior=await complete(f);assert.equal(prior.status,'PASS');
 fs.writeFileSync(path.join(f.receipts,'unrelated.json'),'PRIVATE_UNRELATED');
 f.issue={number:11,body:JSON.stringify(retainedRequest(f,prior))};
 const r=await complete(f);assert.equal(r.status,'FAIL');
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE_UNRELATED/);
});
test('retained references have strict identity shape and cannot express paths, self or duplicate inputs',t=>{
 const f=fixture(t,'export function calculate(){}');
 const good={issueNumber:10,requestId:'pc-prior-test-0000',sourceSha:'a'.repeat(40),resultSha256:'b'.repeat(64)};
 for(const args of [[{$researchResult:{...good,path:'elsewhere'}}],[{$researchResult:{...good,issueNumber:'../1'}}],[{$researchResult:{...good,requestId:f.r.requestId}}],[{$researchResult:good},{$researchResult:good}],[{$researchResult:{...good,resultSha256:'bad'}}]]){
  assert.throws(()=>validateIndependentResearchRequest({...f.r,args}));
 }
 assert.doesNotThrow(()=>validateIndependentResearchRequest({...f.r,args:[{$researchResult:good}]}));
});

test('completed check failure is reusable without changing original verdict or rerunning input',async t=>{
 const f=fixture(t,"export function calculate(arg){if(typeof arg==='string')return {points:[{score:1}],privateValue:'PRIVATE_SENTINEL'};return {points:arg.points};}");
 const prior=await complete(f);assert.equal(prior.status,'FAIL');assert.equal(prior.code,'RESEARCH_RESULT_CHECK_FAILED');assert.equal(prior.researchSummary.completed,true);
 const original=fs.readFileSync(path.join(f.receipts,'research-result-10.json'));
 const stateFile=path.join(f.receipts,'research-'+f.r.requestId+'.json');
 const originalState=fs.readFileSync(stateFile);
 const request=retainedRequest(f,prior);request.checks=[{id:'points',pointer:'/points',length:1,finiteFields:['score']}];
 f.issue={number:11,body:JSON.stringify(request)};
 fs.rmSync(path.join(f.dataRoot,'sets/a/rows/data.json'));
 const next=await complete(f);assert.equal(next.status,'PASS');
 assert.deepEqual(fs.readFileSync(stateFile),originalState);
 assert.deepEqual(fs.readFileSync(path.join(f.receipts,'research-result-10.json')),original);
 assert.doesNotMatch(JSON.stringify(next),/PRIVATE_SENTINEL/);
});
test('failed function cannot be reused as completed research',async t=>{
 const f=fixture(t,"export function calculate(){throw Error('fixture failure');}");
 const prior=await complete(f);assert.equal(prior.status,'FAIL');assert.equal(prior.researchSummary.completed,false);
 let launches=0;f.opts.launch=()=>{launches++;};
 const request=retainedRequest(f,prior);
 const result=await pollIndependentResearch({number:11,body:JSON.stringify(request)},f.opts);
 assert.equal(result.code,'RESEARCH_RESULT_ARCHIVE_MISMATCH');assert.equal(launches,0);
});


test('24GB research budget derives capacity from measured free memory and keeps a system reserve',()=>{
 const GiB=1024**3;
 assert.deepEqual(independentResearchBudget,{
  maxConcurrent:2,maxOldSpaceMiB:1536,systemHeadroomMiB:1024,processOverheadMiB:1024
 });
 assert.equal(independentResearchCapacity(GiB-1),0);
 assert.equal(independentResearchCapacity(GiB),1);
 assert.equal(independentResearchCapacity(1.5*GiB),1);
 assert.equal(independentResearchCapacity(1.5*GiB,1),1);
 assert.equal(independentResearchCapacity(3.5*GiB-1,1),1);
 assert.equal(independentResearchCapacity(3.5*GiB,1),2);
 assert.equal(independentResearchCapacity(3.5*GiB),1);
 assert.equal(independentResearchCapacity(6*GiB),2);
 assert.equal(independentResearchCapacity(9.23*GiB),2);
 assert.equal(independentResearchCapacity(Number.NaN),0);
 assert.equal(independentResearchCapacity(-1),0);
});

test('simultaneous distinct research polls never exceed the two admitted launch slots',async t=>{
 const f=fixture(t,'export function calculate(){}');
 const GiB=1024**3;
 f.opts.freeMemory=()=>9.23*GiB;
 f.opts.isAlive=()=>true;
 let launches=0;
 f.opts.launch=()=>{
  const pid=50000+(++launches);
  return {pid,on(){return this;},unref(){}};
 };
 const second={...f.r,requestId:'pc-generic-test-0002'};
 const third={...f.r,requestId:'pc-generic-test-0003'};
 const results=await Promise.all([
  pollIndependentResearch(f.issue,f.opts),
  pollIndependentResearch({number:11,body:JSON.stringify(second)},f.opts),
  pollIndependentResearch({number:12,body:JSON.stringify(third)},f.opts)
 ]);
 assert.equal(launches,2);
 assert.deepEqual(results.map(x=>x.code).sort(),[
  'RESEARCH_RESOURCE_WAIT','RESEARCH_RUNNING','RESEARCH_RUNNING'
 ]);
});

test('simultaneous duplicate polls share one launch claim',async t=>{
 const f=fixture(t,'export function calculate(){}');
 f.opts.freeMemory=()=>9.23*1024**3;
 let launches=0;
 f.opts.launch=()=>{
  launches++;
  return {pid:51000,on(){return this;},unref(){}};
 };
 const results=await Promise.all([
  pollIndependentResearch(f.issue,f.opts),
  pollIndependentResearch(f.issue,f.opts)
 ]);
 assert.equal(launches,1);
 assert.ok(results.every(x=>x.code==='RESEARCH_RUNNING'));
});

test('low-memory single admission drains queued requests without launching a second concurrent child',async t=>{
 const f=fixture(t,'export function calculate(){}');f.opts.freeMemory=()=>1.5*1024**3;f.opts.isAlive=()=>true;let launches=0;f.opts.launch=()=>({pid:52000+(++launches),on(){return this;},unref(){}});
 const first=await pollIndependentResearch(f.issue,f.opts);assert.equal(first.code,'RESEARCH_RUNNING');
 const second={number:11,body:JSON.stringify({...f.r,requestId:'pc-generic-low-memory-0002'})};
 assert.equal((await pollIndependentResearch(second,f.opts)).code,'RESEARCH_RESOURCE_WAIT');assert.equal(launches,1);
 const state=fs.readdirSync(f.receipts).find(x=>x.startsWith('research-pc-'));const file=path.join(f.receipts,state);const x=JSON.parse(fs.readFileSync(file));x.terminal={status:'PASS',code:'RESEARCH_COMPLETED'};fs.writeFileSync(file,JSON.stringify(x));
 assert.equal((await pollIndependentResearch(second,f.opts)).code,'RESEARCH_RUNNING');assert.equal(launches,2);
});

test('preparation missing input retains ENOENT, stage and declared relative path without fetching or launching',async t=>{
 const f=fixture(t,'export const calculate=()=>null;');f.r.readPaths=['sets/a/missing.json'];f.issue.body=JSON.stringify(f.r);let fetched=0,launched=0;
 const out=await pollIndependentResearch(f.issue,{...f.opts,readJson:async()=>{fetched++;},launch:()=>{launched++;}});
 assert.equal(out.code,'RESEARCH_PREPARATION_FAILED');assert.equal(out.result.stage,'READ_SCOPE');assert.deepEqual(out.result.cause,{code:'ENOENT',path:'sets/a/missing.json'});assert.equal(out.result.executionStarted,false);assert.equal(out.result.diagnosticComplete,true);assert.equal(fetched,0);assert.equal(launched,0);
 assert.equal(fs.existsSync(path.join(f.receipts,'research-'+f.r.requestId+'.json')),false);
 assert.doesNotMatch(JSON.stringify(out),/C:\\|E:\\|research-test-/);
});
test('preparation access denial keeps EACCES but excludes raw message, absolute error path and stack',async t=>{
 const f=fixture(t,'export const calculate=()=>null;'),original=fs.lstatSync,target=fs.realpathSync.native(path.join(f.dataRoot,'sets/a/rows'));
 t.mock.method(fs,'lstatSync',function(p,...rest){if(p===target)throw Object.assign(Error('SECRET_TOKEN E:/private/config.json'),{code:'EACCES',path:'E:/private/config.json'});return original.call(this,p,...rest);});
 const out=await pollIndependentResearch(f.issue,f.opts);assert.equal(out.result.cause.code,'EACCES');assert.equal(out.result.cause.path,'sets/a/rows');assert.equal(out.result.stage,'READ_SCOPE');assert.doesNotMatch(JSON.stringify(out),/SECRET_TOKEN|private|stack|message/);
});
test('preparation source failure identifies exact source stage and dependency path',async t=>{
 const f=fixture(t,"import {plus} from '../lib/helper.mjs';export const calculate=()=>plus(1);");
 const readJson=async endpoint=>{if(endpoint==='git/blobs/'+hash('export const plus=x=>x+1;'))throw Object.assign(Error('PRIVATE_RAW_MESSAGE'),{code:'HTTP_403'});return f.readJson(endpoint);};
 const out=await pollIndependentResearch(f.issue,{...f.opts,readJson});assert.equal(out.result.stage,'SOURCE_BLOB');assert.deepEqual(out.result.cause,{code:'HTTP_403',path:'lib/helper.mjs'});assert.equal(out.result.executionStarted,false);assert.doesNotMatch(JSON.stringify(out),/PRIVATE_RAW_MESSAGE/);
});
test('unavailable original code is explicitly diagnostic incomplete without inventing a cause',async t=>{
 const f=fixture(t,'export const calculate=()=>null;');const out=await pollIndependentResearch(f.issue,{...f.opts,readJson:async()=>{throw Error('PRIVATE_RAW_MESSAGE');}});
 assert.equal(out.result.stage,'SOURCE_COMMIT');assert.deepEqual(out.result.cause,{code:'UNVERIFIED'});assert.equal(out.result.diagnosticComplete,false);assert.doesNotMatch(JSON.stringify(out),/PRIVATE_RAW_MESSAGE/);
});
test('directory input failure reports the actual nested relative file rather than only the granted directory',async t=>{
 const f=fixture(t,'export const calculate=()=>null;'),original=fs.lstatSync,target=fs.realpathSync.native(path.join(f.dataRoot,'sets/a/rows/data.json'));
 t.mock.method(fs,'lstatSync',function(p,...rest){if(p===target)throw Object.assign(Error('PRIVATE_MESSAGE'),{code:'EACCES',path:target});return original.call(this,p,...rest);});
 const out=await pollIndependentResearch(f.issue,f.opts);assert.deepEqual(out.result.cause,{code:'EACCES',path:'sets/a/rows/data.json'});assert.doesNotMatch(JSON.stringify(out),/PRIVATE_MESSAGE|research-test-/);
});