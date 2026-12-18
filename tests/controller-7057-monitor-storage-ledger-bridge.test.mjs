import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createVerifiedLedgerExecution} from '../tools/7057-monitor-storage-ledger-bridge.mjs';
const bytes=Buffer.from('evidence'),hash=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const rev='1'.repeat(40),next='2'.repeat(40),request={namespace:'7057',mode:'bootstrap',expectedRevision:rev,evidenceSha256:hash(bytes)};
const record={key:'req/'+'a'.repeat(40)+'/'+'b'.repeat(64),issueNumber:1,runId:2,receiptId:'gmail:abc',notificationStatus:'DELIVERED',deliveredAt:'2026-12-18T00:00:00Z'};
function fixture(){let calls=0,saved;const io={bootstrapInventory:({bytes})=>{calls++;saved=bytes;return {status:'COMMITTED',revision:next,blobSha:blob(bytes)};},readPinned:()=>({revision:next,bytes:saved,blobSha:blob(saved)})};return {count:()=>calls,io,readVerifiedRecord:()=>record,readTrustedSnapshot:()=>null};}
test('missing provider rejected',()=>assert.throws(()=>createVerifiedLedgerExecution({io:{}})));
test('unverified record blocks write',async()=>{const f=fixture();f.readVerifiedRecord=()=>null;assert.equal((await createVerifiedLedgerExecution(f)(request,bytes)).status,'BLOCKED');assert.equal(f.count(),0);});
test('bootstrap uses existing CAS writer and readback',async()=>{const f=fixture();assert.equal((await createVerifiedLedgerExecution(f)(request,bytes)).status,'RECORDED');assert.equal(f.count(),1);});
test('append requires independently trusted snapshot',async()=>{const f=fixture();assert.equal((await createVerifiedLedgerExecution(f)({...request,mode:'append'},bytes)).code,'SNAPSHOT_UNVERIFIED');assert.equal(f.count(),0);});
test('append revalidates every prior receipt before CAS',async()=>{const f=fixture(),prior={...record,key:'old/'+'a'.repeat(40)+'/'+'b'.repeat(64),receiptId:'gmail:old'},old=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_LEDGER_V2',records:[prior]}));f.readTrustedSnapshot=()=>({revision:rev,sha256:hash(old)});f.io.readPinned=()=>({revision:rev,bytes:old,blobSha:blob(old)});f.readVerifiedRecord=arg=>arg.priorRecord?null:record;assert.equal((await createVerifiedLedgerExecution(f)({...request,mode:'append'},bytes)).code,'RECEIPT_UNVERIFIED');assert.equal(f.count(),0);});
