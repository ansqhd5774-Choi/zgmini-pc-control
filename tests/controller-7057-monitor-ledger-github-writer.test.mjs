import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createMonitorLedgerGithubWriter} from '../tools/7057-monitor-ledger-github-writer.mjs';
const path='monitor/7057/inventory.json',revision='1'.repeat(40),next='2'.repeat(40),bytes=Buffer.from('fixture'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const file={type:'file',path,encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:blob(bytes)};
const response=x=>({ok:true,json:async()=>x});
function fixture(replies){const calls=[];const io=createMonitorLedgerGithubWriter({token:'fixture-token',branch:'fixture-branch',fetchImpl:async(url,options)=>{calls.push({url,options});if(!replies.length)throw Error('unexpected call');return response(replies.shift());}});return {io,calls};}
const args={expectedBlobSha:blob(bytes),expectedRevision:revision,bytes:Buffer.from('next')};
test('pinned read verifies bytes',async()=>{const f=fixture([file]);assert.deepEqual(await f.io.readPinned(revision),{revision,blobSha:blob(bytes),bytes});assert.ok(f.calls[0].url.endsWith('?ref='+revision));});
test('CAS binds expected head and fixed path',async()=>{const f=fixture([file,{data:{createCommitOnBranch:{commit:{oid:next}}}}]);assert.equal((await f.io.compareAndSwap(args)).revision,next);assert.equal(f.calls.length,2);const input=JSON.parse(f.calls[1].options.body).variables.input;assert.equal(input.expectedHeadOid,revision);assert.equal(input.branch.repositoryNameWithOwner,'ansqhd5774-Choi/zgmini-private-results');assert.deepEqual(input.fileChanges.additions,[{path,contents:args.bytes.toString('base64')}]);});
test('blob conflict prevents mutation',async()=>{const f=fixture([file]);assert.equal((await f.io.compareAndSwap({...args,expectedBlobSha:'0'.repeat(40)})).status,'CONFLICT');assert.equal(f.calls.length,1);});
test('GraphQL errors remain unknown without retry',async()=>{const f=fixture([file,{errors:[{message:'head changed'}]}]);assert.equal((await f.io.compareAndSwap(args)).status,'UNKNOWN');assert.equal(f.calls.length,2);});
test('corrupt bytes prevent mutation',async()=>{const f=fixture([{...file,sha:'0'.repeat(40)}]);await assert.rejects(f.io.compareAndSwap(args),/FILE_INVALID/);assert.equal(f.calls.length,1);});
test('missing token rejected',()=>assert.throws(()=>createMonitorLedgerGithubWriter({branch:'fixture'}),/WRITER_CONFIG_INVALID/));

const first=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_LEDGER_V2',records:[{receiptId:'fixture'}]}));
const preflight={nameWithOwner:'ansqhd5774-Choi/zgmini-private-results',isPrivate:true,object:{oid:revision,__typename:'Commit'},target:null,ref:{target:{oid:revision,__typename:'Commit'}}};
function bootstrapFixture(replies){const calls=[];const io=createMonitorLedgerGithubWriter({token:'fixture',branch:'main',fetchImpl:async(url,options)=>{calls.push(JSON.parse(options.body));return response(replies.shift());}});return {io,calls};}
const firstArgs={expectedRevision:revision,bytes:first,verifyReceipt:()=>true};
test('bootstrap uses pinned absence and expected head',async()=>{const f=bootstrapFixture([{data:{repository:preflight}},{data:{createCommitOnBranch:{commit:{oid:next}}}}]);assert.equal((await f.io.bootstrapInventory(firstArgs)).status,'COMMITTED');assert.equal(f.calls[1].variables.input.expectedHeadOid,revision);assert.equal(f.calls.length,2);});
test('bootstrap rejects empty or unverified records without network',async()=>{const f=bootstrapFixture([]);for(const a of [{...firstArgs,verifyReceipt:()=>false},{...firstArgs,bytes:Buffer.from('{"schema":"ZGMINI_CLINE_MONITOR_LEDGER_V2","records":[]}')}])assert.equal((await f.io.bootstrapInventory(a)).status,'BLOCKED');assert.equal(f.calls.length,0);});
test('bootstrap existing path or stale head blocks mutation',async()=>{for(const patch of [{target:{oid:next,__typename:'Blob'}},{ref:{target:{oid:next,__typename:'Commit'}}}]){const f=bootstrapFixture([{data:{repository:{...preflight,...patch}}}]);assert.equal((await f.io.bootstrapInventory(firstArgs)).status,'CONFLICT');assert.equal(f.calls.length,1);}});
test('bootstrap denied or partial response is not absence',async()=>{for(const reply of [{errors:[{message:'denied'}]},{data:{repository:{...preflight,target:undefined}}}]){const f=bootstrapFixture([reply]);assert.equal((await f.io.bootstrapInventory(firstArgs)).status,'UNKNOWN');assert.equal(f.calls.length,1);}});
test('bootstrap uncertain mutation never retries',async()=>{const f=bootstrapFixture([{data:{repository:preflight}},{errors:[{message:'stale'}]}]);assert.equal((await f.io.bootstrapInventory(firstArgs)).status,'UNKNOWN');assert.equal(f.calls.length,2);});
