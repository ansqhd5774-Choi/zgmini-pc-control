import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateWriterConfigSuccessor,validateVersionedWriterConfigSuccessor} from '../tools/independent-cas-install.mjs';
import {buildVersionedConfigTransition} from '../writer-b/config-source-cas.mjs';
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

test('legacy source-only proof cannot explain an opted-in generation',()=>{
 const f=fixture();f.before=Buffer.from(f.before.toString().replace('"enabled"', '"sourceActivation": "'+'1'.repeat(64)+'", "enabled"'));f.current=Buffer.from(f.before.toString().replace(f.preimage.head,f.head));f.expectedBefore=f.preimage.originalConfigSha256=hash(f.before);
 assert.throws(()=>validateWriterConfigSuccessor(f),{code:'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED'});
});
function versionedFixture(){
 const f=fixture(),prior='1'.repeat(64);
 f.before=Buffer.from(f.before.toString().replace('"enabled"', '"sourceActivation": "'+prior+'", "enabled"'));f.expectedBefore=f.preimage.originalConfigSha256=hash(f.before);
 const plan=buildVersionedConfigTransition({expected:f.before,from:f.preimage.head,to:f.head,id:f.requestId,manifestSha256:f.preimage.manifestSha256,previousReceiptSha256:prior});
 f.current=plan.bytes;
 const p={...f.provenance,mode:'LOCAL_OVERLAY',localOnly:true,preparedTreeOid:'d'.repeat(40),localRef:'refs/heads/writer-b/'+f.requestId};
 f.provenanceBytes=Buffer.from(JSON.stringify(p)+'\n');
 const root='E:\\ZGmini\\projects\\releases\\'+f.head;
 f.release={root,head:f.head,treeOid:p.preparedTreeOid,refHead:f.head,detached:true,commonDirectoryVerified:true,clean:true};
 const rows=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'].map((phase,i)=>({[i===0?'status':'phase']:phase}));
 rows.push({phase:'RELEASE_ACTIVATION_INTENT',intent:{...plan.intent,receiptSha256:plan.receiptSha256,configAfterSha256:hash(f.current)}},{phase:'FINALIZED',at:f.finalizedAt,outcome:'WRITER_RELEASE_ACTIVATED_VERIFIED',releaseRoot:root,provenanceSha256:hash(f.provenanceBytes),activationReceiptSha256:plan.receiptSha256});
 f.receipt.code='WRITER_RELEASE_ACTIVATED_VERIFIED';
 const bind=()=>{f.journalBytes=Buffer.from(rows.map(x=>JSON.stringify(x)).join('\n')+'\n');f.receipt.writerActivationJournalSha256=hash(f.journalBytes);};
 bind();return Object.assign(f,{rows,bind});
}
test('exact versioned successor accepts only the CAS-generated two-field transition',()=>{
 const f=versionedFixture(),r=validateVersionedWriterConfigSuccessor(f);assert.equal(r.beforeSha256,hash(f.before));assert.equal(r.afterSha256,hash(f.current));assert.equal(r.sourceSha,f.head);assert.doesNotMatch(JSON.stringify(r),/DO_NOT_RETURN|enabled|releaseRoot/);
});
for(const [name,mutate] of [
 ['legacy result',f=>f.receipt.code='WRITER_B_INSTALLED_VERIFIED'],
 ['wrong receipt digest',f=>f.receipt.writerActivationJournalSha256='0'.repeat(64)],
 ['other config change',f=>f.current=Buffer.from(f.current.toString().replace('true','false'))],
 ['same generation',f=>f.current=Buffer.from(f.before.toString().replace(f.preimage.head,f.head))],
 ['wrong root',f=>f.release.root+='-other'],
 ['wrong head',f=>f.release.head='c'.repeat(40)],
 ['wrong tree',f=>f.release.treeOid='c'.repeat(40)],
 ['wrong ref',f=>f.release.refHead='c'.repeat(40)],
 ['attached release',f=>f.release.detached=false],
 ['different repository',f=>f.release.commonDirectoryVerified=false],
 ['dirty release',f=>f.release.clean=false],
 ['wrong provenance',f=>f.provenanceBytes=Buffer.from('{}')],
 ['bootstrap',f=>f.before=fixture().before],
 ['partial journal',f=>{f.rows.pop();f.bind();}],
 ['forged activation generation',f=>{f.rows.at(-1).activationReceiptSha256='f'.repeat(64);f.bind();}],
 ['failed final result',f=>{f.rows.at(-1).outcome='FAILED';f.bind();}]
]){
 test('versioned successor rejects '+name,()=>{const f=versionedFixture();mutate(f);assert.throws(()=>validateVersionedWriterConfigSuccessor(f),{code:'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED'});});
}
