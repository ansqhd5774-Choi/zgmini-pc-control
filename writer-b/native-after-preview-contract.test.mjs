import test from 'node:test';
import assert from 'node:assert/strict';
import {assertNativeAfterPreviewEvidence} from './native-after-preview-contract.mjs';
const source='269445d29a4f12b58799d5423b88c8429eedc92c',manifest='a'.repeat(64),before='b'.repeat(64),candidate='c'.repeat(64),after='d'.repeat(64);
function fixture(){
 const insertions=[{anchor:'const anchor=1;',position:'after',text:'// approved\n'}],path='scripts/pc-writer/run-local.mjs';
 const file={path,change:'M',afterSha256:after,candidateSha256:candidate,insertions};
 const scope={files:[{path,change:'M',nativeAfter:{insertions}}]};
 const ledger={report:{result:{scopedPreimage:{nativeAfterStatus:{status:'PASS',nativeSourceSha:source,nativeManifestSha256:manifest},files:[{path,nativeAfter:{path,nativeSourceSha:source,nativeManifestSha256:manifest,beforeSha256:before,candidateSha256:candidate,afterSha256:after}}]}}}};
 const plan={source,previousSelector:{manifestSha256:manifest},overlay:[{path,beforeSha256:before}]};
 return {effect:{files:[file]},aScope:scope,ledger,plan};
}
test('Native B accepts only exact A-derived selected-root AFTER, candidate and before hashes',()=>{
 const f=fixture();assert.equal(assertNativeAfterPreviewEvidence(f),true);
});
test('Native B rejects an unobserved or mismatched AFTER proof',()=>{
 for(const mutate of [
  x=>x.ledger.report.result.scopedPreimage.files[0].nativeAfter.afterSha256='e'.repeat(64),
  x=>x.ledger.report.result.scopedPreimage.nativeAfterStatus.nativeSourceSha='e'.repeat(40),
  x=>x.effect.files[0].candidateSha256='e'.repeat(64),
  x=>x.effect.files[0].insertions[0].text='// other\n',
  x=>x.aScope.files[0].nativeAfter.insertions=[],
  x=>x.plan.overlay[0].beforeSha256='e'.repeat(64),
  x=>x.ledger.report.result.scopedPreimage.nativeAfterStatus.status='STATE_UNKNOWN'
 ]){const f=fixture();mutate(f);assert.throws(()=>assertNativeAfterPreviewEvidence(f),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});}
});
test('Native B rejects missing, duplicate or extra preview targets',()=>{
 const f=fixture();f.effect.files[0].insertions=undefined;delete f.effect.files[0].insertions;
 assert.throws(()=>assertNativeAfterPreviewEvidence(f),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});
 const g=fixture();g.aScope.files.push({...g.aScope.files[0]});
 assert.throws(()=>assertNativeAfterPreviewEvidence(g),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});
});
