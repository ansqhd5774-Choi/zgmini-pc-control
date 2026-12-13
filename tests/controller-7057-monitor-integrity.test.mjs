import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyDeliveredProposal as verify} from '../tools/7057-monitor-integrity.mjs';
const expected={requestId:'fixture-7057',sourceSha:'a'.repeat(40)};
const artifact={schema:'ZGMINI_CLINE_STORED_PROPOSAL_V1',evidence:{status:'RESULT_VALID',sourceSha:expected.sourceSha,changesCount:1},patch:{status:'PATCH_VALID',...expected,changes:[{}]}};
function fixture(bytes=Buffer.from(JSON.stringify(artifact))){
 const sha256=createHash('sha256').update(bytes).digest('hex');
 const blobSha=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
 return {bytes,receipt:{status:'DELIVERED',code:'DEV_PRIVATE_DELIVERY_VERIFIED',repository:'ansqhd5774-Choi/zgmini-private-results',proposalOnly:true,...expected,bytes:bytes.length,sha256,blobSha,path:'cline-development/'+expected.requestId+'/'+expected.sourceSha+'/'+sha256+'.json'}};
}
const {bytes,receipt}=fixture();
test('valid original and stable identity',()=>{const a=verify(bytes,receipt,expected);assert.equal(a.verified,true);assert.equal(a.dedupKey,verify(bytes,receipt,expected).dedupKey);});
for(const [field,value,code] of [['bytes',0,'DIGEST_MISMATCH'],['sha256','0'.repeat(64),'DIGEST_MISMATCH'],['blobSha','0'.repeat(40),'DIGEST_MISMATCH'],['path','wrong','PATH_MISMATCH'],['requestId','other','IDENTITY_MISMATCH'],['sourceSha','b'.repeat(40),'IDENTITY_MISMATCH'],['status','PENDING','RECEIPT_INVALID'],['repository','other','RECEIPT_INVALID']]){
 test('reject '+field,()=>assert.equal(verify(bytes,{...receipt,[field]:value},expected).code,code));
}
test('reject decoded text',()=>assert.equal(verify(bytes.toString(),receipt,expected).code,'ORIGINAL_BYTES_REQUIRED'));
test('reject changed bytes',()=>{const changed=Buffer.from(bytes);changed[0]^=1;assert.equal(verify(changed,receipt,expected).code,'DIGEST_MISMATCH');});
test('reject invalid UTF8 even with matching digest',()=>{const f=fixture(Buffer.from([255]));assert.equal(verify(f.bytes,f.receipt,expected).code,'ORIGINAL_INVALID');});
test('reject mismatched content even with matching digest',()=>{const f=fixture(Buffer.from(JSON.stringify({...artifact,patch:{...artifact.patch,requestId:'other'}})));assert.equal(verify(f.bytes,f.receipt,expected).code,'CONTENT_MISMATCH');});
