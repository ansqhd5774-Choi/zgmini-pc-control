import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {appendMonitorLedger} from '../tools/7057-monitor-ledger-writer.mjs';
const hash=(b)=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const record={key:'request-1/'+'a'.repeat(40)+'/'+'b'.repeat(64),issueNumber:8048,runId:50302696333,receiptId:'fixture-1',notificationStatus:'DELIVERED',deliveredAt:'2026-12-18T00:00:00Z'};
function fixture(records=[]){
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_LEDGER_V2',records})+'\n');
 const snapshot={bytes,blobSha:blob(bytes),revision:'1'.repeat(40)};
 let writes=0,reads=0,saved;
 const io={compareAndSwap:async x=>{writes++;assert.equal(x.expectedBlobSha,snapshot.blobSha);assert.equal(x.expectedRevision,snapshot.revision);saved={bytes:x.bytes,blobSha:blob(x.bytes),revision:'2'.repeat(40)};return {status:'COMMITTED',...saved};},readPinned:async revision=>{reads++;assert.equal(revision,saved.revision);return saved;}};
 return {args:{snapshot,expectedSha256:hash(bytes),record,verifyReceipt:()=>true,io},counts:()=>[writes,reads],saved:()=>saved};
}
test('single CAS and pinned readback',async()=>{const f=fixture();assert.equal((await appendMonitorLedger(f.args)).status,'RECORDED');assert.deepEqual(f.counts(),[1,1]);});
test('restart duplicate is unchanged',async()=>{const f=fixture([record]);assert.equal((await appendMonitorLedger(f.args)).status,'UNCHANGED');assert.deepEqual(f.counts(),[0,0]);});
test('invalid receipt blocks writes',async()=>{const f=fixture();f.args.verifyReceipt=()=>false;assert.equal((await appendMonitorLedger(f.args)).code,'RECEIPT_UNVERIFIED');assert.deepEqual(f.counts(),[0,0]);});
test('wrong blob blocks writes',async()=>{const f=fixture();f.args.snapshot.blobSha='0'.repeat(40);assert.equal((await appendMonitorLedger(f.args)).code,'WRITER_INPUT_INVALID');assert.deepEqual(f.counts(),[0,0]);});
test('wrong digest blocks writes',async()=>{const f=fixture();f.args.expectedSha256='0'.repeat(64);assert.equal((await appendMonitorLedger(f.args)).code,'SNAPSHOT_INVALID');assert.deepEqual(f.counts(),[0,0]);});
test('CAS conflict no retry',async()=>{const f=fixture();let n=0;f.args.io.compareAndSwap=async()=>{n++;return {status:'CONFLICT'};};assert.equal((await appendMonitorLedger(f.args)).code,'CAS_CONFLICT');assert.equal(n,1);});
test('unknown write no retry',async()=>{const f=fixture();let n=0;f.args.io.compareAndSwap=async()=>{n++;throw Error('timeout');};assert.equal((await appendMonitorLedger(f.args)).status,'UNKNOWN');assert.equal(n,1);});
test('readback mismatch is unknown',async()=>{const f=fixture();f.args.io.readPinned=async()=>f.args.snapshot;assert.equal((await appendMonitorLedger(f.args)).code,'READBACK_MISMATCH');assert.deepEqual(f.counts(),[1,0]);});
test('readback failure is unknown',async()=>{const f=fixture();f.args.io.readPinned=async()=>{throw Error('offline');};assert.equal((await appendMonitorLedger(f.args)).code,'READBACK_FAILED');assert.deepEqual(f.counts(),[1,0]);});

import {bootstrapMonitorLedger} from '../tools/7057-monitor-ledger-writer.mjs';
test('first record bootstrap verifies exact pinned bytes',async()=>{let saved,n=0;const io={bootstrapInventory:async x=>{n++;assert.equal(JSON.parse(x.bytes).records.length,1);saved={bytes:x.bytes,blobSha:blob(x.bytes),revision:'2'.repeat(40)};return {status:'COMMITTED',...saved};},readPinned:async()=>saved};const args={expectedRevision:'1'.repeat(40),record,verifyReceipt:()=>true,io};assert.equal((await bootstrapMonitorLedger(args)).status,'RECORDED');assert.equal(n,1);assert.equal((await bootstrapMonitorLedger({...args,verifyReceipt:()=>false})).code,'RECEIPT_UNVERIFIED');assert.equal(n,1);});
test('first record bootstrap conflict and bad readback never replay',async()=>{let n=0;const args={expectedRevision:'1'.repeat(40),record,verifyReceipt:()=>true,io:{bootstrapInventory:async()=>{n++;return {status:'CONFLICT'};},readPinned:async()=>{throw Error('unexpected');}}};assert.equal((await bootstrapMonitorLedger(args)).code,'CAS_CONFLICT');assert.equal(n,1);args.io.bootstrapInventory=async x=>{n++;return {status:'COMMITTED',revision:'2'.repeat(40),blobSha:blob(x.bytes)};};assert.equal((await bootstrapMonitorLedger(args)).code,'READBACK_FAILED');assert.equal(n,2);});
