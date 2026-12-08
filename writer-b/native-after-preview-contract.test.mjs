import test from 'node:test';
import assert from 'node:assert/strict';
import {assertNativeAfterPreviewEvidence} from './native-after-preview-contract.mjs';
const source='269445d29a4f12b58799d5423b88c8429eedc92c',manifest='a'.repeat(64),before='b'.repeat(64),candidate='c'.repeat(64),after='d'.repeat(64);
function fixture(){
 const insertions=[{anchor:'  // Reuse the existing public snapshot table; publish only the bounded display score.',position:'before',text:'  // Native-only approved insertion\n'}],path='scripts/pc-writer/run-local.mjs';
 const effectFile={path,change:'M',afterSha256:after,candidateSha256:candidate,insertions};
 const scope={files:[{path,change:'M',nativeAfter:{candidateSha256:candidate,insertions:structuredClone(insertions)}}]};
 const ledger={report:{result:{scopedPreimage:{nativeAfterStatus:{status:'PASS',nativeSourceSha:source,nativeManifestSha256:manifest,candidateSourceSha:'4f59579d9ecce263d2b5b67ed9b560da56a3d4f6'},files:[{path,nativeAfter:{path,nativeSourceSha:source,nativeManifestSha256:manifest,beforeSha256:before,candidateSha256:candidate,afterSha256:after}}]}}}};
 const plan={source,previousSelector:{manifestSha256:manifest},overlay:[{path,beforeSha256:before}]};
 return {effect:{candidateSourceSha:'4f59579d9ecce263d2b5b67ed9b560da56a3d4f6',files:[effectFile]},aScope:scope,ledger,plan};
}
test('Native B requires exact A-derived AFTER hash, candidate, before and selected-release pins',()=>{
 const f=fixture();assert.equal(assertNativeAfterPreviewEvidence(f),true);
});
test('Native B rejects forged hash, source, selector, insertion or preimage',()=>{
 const mutations=[
  x=>x.ledger.report.result.scopedPreimage.files[0].nativeAfter.afterSha256='e'.repeat(64),
  x=>x.ledger.report.result.scopedPreimage.nativeAfterStatus.nativeSourceSha='e'.repeat(40),
  x=>x.ledger.report.result.scopedPreimage.nativeAfterStatus.candidateSourceSha='e'.repeat(40),
  x=>x.effect.files[0].candidateSha256='e'.repeat(64),
  x=>x.effect.files[0].insertions[0].text='// changed\n',
  x=>x.aScope.files[0].nativeAfter.insertions=[],
  x=>x.plan.overlay[0].beforeSha256='e'.repeat(64),
  x=>x.ledger.report.result.scopedPreimage.nativeAfterStatus.status='STATE_UNKNOWN'
 ];
 for(const mutate of mutations){const f=fixture();mutate(f);assert.throws(()=>assertNativeAfterPreviewEvidence(f),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});}
});
test('Native B rejects absent or duplicated approval targets',()=>{
 const f=fixture();delete f.effect.files[0].insertions;
 assert.throws(()=>assertNativeAfterPreviewEvidence(f),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});
 const g=fixture();g.aScope.files.push({...g.aScope.files[0]});
 assert.throws(()=>assertNativeAfterPreviewEvidence(g),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});
});

test('explicit insertion contract version is checked before effects, while legacy A proof remains valid',()=>{
 const f=fixture();assert.equal(assertNativeAfterPreviewEvidence(f),true);f.ledger.report.result.scopedPreimage.nativeAfterStatus.insertionContractVersion='ZGMINI_WRITER_INSERTIONS_V1';assert.equal(assertNativeAfterPreviewEvidence(f),true);f.ledger.report.result.scopedPreimage.nativeAfterStatus.insertionContractVersion='FUTURE_UNSUPPORTED';assert.throws(()=>assertNativeAfterPreviewEvidence(f),{code:'WRITER_NATIVE_AFTER_CONTRACT_VERSION_STOP'});
});
