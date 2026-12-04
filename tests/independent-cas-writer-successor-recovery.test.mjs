import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateWriterConfigSuccessor} from '../tools/independent-cas-install.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const requestId='19280000-5761-4db6-9c31-202612040004',base='a'.repeat(40),head='b'.repeat(40),manifest='c'.repeat(64);
 const before=Buffer.from('{\n "source": "'+base+'", "enabled": true, "private": "DO_NOT_RETURN"\n}');
 return {requestId,before,current:Buffer.from(before.toString().replace(base,head)),expectedBefore:hash(before),preimage:{requestId,head:base,manifestSha256:manifest,originalConfigSha256:hash(before)},provenance:{schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',requestId,baseHead:base,preparedLocalSha:head,manifestSha:manifest},receipt:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',code:'WRITER_B_INSTALLED_VERIFIED',writerManifestSha256:manifest,writerSourceSha:head},head,installAt:'2026-12-04T05:50:49Z',finalizedAt:'2026-12-04T06:03:51Z'};
}
test('an exact finalized Writer successor explains only the source-byte transition',()=>{
 const f=fixture(),r=validateWriterConfigSuccessor(f);assert.equal(r.beforeSha256,hash(f.before));assert.equal(r.afterSha256,hash(f.current));assert.equal(r.sourceSha,f.head);assert.doesNotMatch(JSON.stringify(r),/DO_NOT_RETURN|enabled/);
});
for(const mutate of [f=>f.current=Buffer.from(f.current.toString().replace('true','false')),f=>f.current=Buffer.from(f.current.toString()+' '),f=>f.expectedBefore='d'.repeat(64),f=>f.receipt.status='UNKNOWN',f=>f.receipt.writerManifestSha256='d'.repeat(64),f=>f.preimage.requestId='other',f=>f.provenance.preparedLocalSha='d'.repeat(40),f=>f.head='d'.repeat(40),f=>f.finalizedAt=f.installAt,f=>f.receipt.code='WRITER_B_INSTALL_STOP_RESTORED']){
 test('unexplained, failed or unrelated changes remain blocked',()=>{const f=fixture();mutate(f);assert.throws(()=>validateWriterConfigSuccessor(f),{code:'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED'});});
}
