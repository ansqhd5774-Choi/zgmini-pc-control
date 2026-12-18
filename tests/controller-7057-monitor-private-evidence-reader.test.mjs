import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createPrivateEvidenceReader} from '../tools/7057-monitor-private-evidence-reader.mjs';
const repo='ansqhd5774-Choi/zgmini-private-results',bytes=Buffer.from('fixture'),revision='a'.repeat(40),evidenceSha256=createHash('sha256').update(bytes).digest('hex'),path='monitor/7057/receipts/'+evidenceSha256+'.json',blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
function fixture({id=42,privateRepo=true,file={}}={}){
 const calls=[];
 const fetchImpl=async(url,opts)=>{calls.push({url,method:opts.method});const u=new URL(url);const data=u.pathname.includes('/contents/')?{type:'file',path,encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:blob,...file}:{id,full_name:repo,private:privateRepo};return {ok:true,json:async()=>data,headers:{get:()=>null}};};
 return {calls,reader:createPrivateEvidenceReader({token:'fixture',repositoryId:42,fetchImpl})};
}
test('pinned private evidence GET only',async()=>{const f=fixture();assert.deepEqual(await f.reader.readEvidence({revision,evidenceSha256}),bytes);assert.equal(f.calls.length,2);assert.ok(f.calls.every(c=>c.method==='GET'));assert.equal(new URL(f.calls[1].url).searchParams.get('ref'),revision);assert.ok(new URL(f.calls[1].url).pathname.endsWith(path));});
test('invalid locator blocks before network',async()=>{const f=fixture();await assert.rejects(f.reader.readEvidence({revision:'main',evidenceSha256}));assert.equal(f.calls.length,0);});
test('wrong repository identity or visibility blocks',async()=>{for(const opts of [{id:43},{privateRepo:false}]){const f=fixture(opts);await assert.rejects(f.reader.readEvidence({revision,evidenceSha256}));assert.equal(f.calls.length,1);}});
test('wrong blob or evidence digest blocks',async()=>{for(const file of [{sha:'b'.repeat(40)},{content:Buffer.from('changed').toString('base64'),size:7,sha:createHash('sha1').update('blob 7\0changed').digest('hex')}]){const f=fixture({file});await assert.rejects(f.reader.readEvidence({revision,evidenceSha256}),/EVIDENCE_INTEGRITY/);}});
test('oversized evidence blocks',async()=>{const b=Buffer.alloc(65537);const f=fixture({file:{content:b.toString('base64'),size:b.length}});await assert.rejects(f.reader.readEvidence({revision,evidenceSha256}),/EVIDENCE_SIZE/);});
