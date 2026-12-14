import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSurveyIndex,
  createSurveyCheckpoint,
  advanceSurveyCheckpoint,
  mergeSurveyEntries,
  normalizeSurveyCandidate,
  verifyCheckpointResume,
  verifySurveyCandidate,
} from '../controller/survey-index-checkpoint.mjs';

const C='a'.repeat(40), B='b'.repeat(40), L='c'.repeat(40), D='d'.repeat(40);
const cRepo='ansqhd5774-Choi/zgmini-pc-control';
const pRepo='ansqhd5774-Choi/zgmini';

const candidate=(overrides={})=>({
  repository:cRepo,
  path:'controller/example.mjs',
  blobSha:B,
  sourceCommit:C,
  batch:76,
  evidencePath:'docs/operations/shared-skill-new-paths-batch76-6869.md',
  evidenceSha:L,
  ...overrides,
});

function baseline(repository,count,paths,blobSha) {
  return {
    repository,
    path: repository===cRepo
      ?'docs/operations/shared-skill-controller-index-batch75-6869.json'
      :'docs/operations/shared-skill-product-index-batch75-6869.json',
    blobSha,
    count,
    paths,
    sourceBatches:[75],
    sourceCommits:[C],
  };
}

const cBaseline=baseline(cRepo,1,['controller/legacy.mjs'],D);
const pBaseline=baseline(pRepo,1,['lib/legacy.mjs'],L);

test('normalizes exact repository/path/blob/source/evidence identity',()=>{
  const result=normalizeSurveyCandidate(candidate());
  assert.equal(result.path,'controller/example.mjs');
  assert.equal(result.batch,76);
});

test('rejects traversal, absolute, backslash and unsupported repository paths',()=>{
  for(const path of ['../x.mjs','controller/../x.mjs','/root.mjs','controller\\x.mjs','controller//x.mjs']) {
    assert.throws(()=>normalizeSurveyCandidate(candidate({path})));
  }
  assert.throws(()=>normalizeSurveyCandidate(candidate({repository:'other/repo'})));
});

test('source tree verification distinguishes verified, missing and mismatched blobs',()=>{
  assert.equal(verifySurveyCandidate(candidate(),new Map([['controller/example.mjs',B]])).status,'VERIFIED');
  assert.equal(verifySurveyCandidate(candidate(),new Map()).reason,'SOURCE_PATH_NOT_FOUND');
  assert.equal(verifySurveyCandidate(candidate(),new Map([['controller/example.mjs',D]])).reason,'SOURCE_BLOB_MISMATCH');
});

test('same path and blob merge evidence occurrences without duplicate version',()=>{
  const one={...candidate(),status:'VERIFIED'};
  const two={...candidate({batch:77,evidencePath:'docs/operations/shared-skill-new-paths-batch77-6869.md',evidenceSha:D}),status:'VERIFIED'};
  const entries=mergeSurveyEntries([], [one,two]);
  assert.equal(entries.length,1);
  assert.equal(entries[0].evidenceOccurrences.length,2);
});

test('same path with changed blob remains a separate immutable version',()=>{
  const entries=mergeSurveyEntries([], [
    {...candidate(),status:'VERIFIED'},
    {...candidate({blobSha:D,sourceCommit:L,batch:77}),status:'VERIFIED'},
  ]);
  assert.equal(entries.length,2);
});

test('UNKNOWN candidate is retained but not counted as verified',()=>{
  const entries=mergeSurveyEntries([], [
    {...candidate(),status:'UNKNOWN',reason:'SOURCE_BLOB_MISMATCH'},
  ]);
  const index=createSurveyIndex({
    sourceBaseCommit:C,
    controllerBaseline:cBaseline,
    productBaseline:pBaseline,
    entries,
  });
  assert.equal(index.totals.unknownAssetVersions,1);
  assert.equal(index.totals.verifiedAssetVersions,0);
  assert.equal(index.totals.uniqueVerifiedPaths,2);
});

test('legacy B75 paths remain byte-for-byte compatible in the index structure',()=>{
  const index=createSurveyIndex({
    sourceBaseCommit:C,
    controllerBaseline:cBaseline,
    productBaseline:pBaseline,
    entries:[],
  });
  assert.deepEqual(index.baseline.controller.paths,['controller/legacy.mjs']);
  assert.deepEqual(index.baseline.product.paths,['lib/legacy.mjs']);
  assert.equal(index.totals.baselinePaths,2);
});

test('checkpoint advances only after a complete, read-back-verified ledger commit',()=>{
  const first={batch:76,path:'docs/operations/shared-skill-new-paths-batch76-6869.md',blobSha:L,repository:cRepo,sourceCommit:C};
  const second={batch:77,path:'docs/operations/shared-skill-new-paths-batch77-6869.md',blobSha:D,repository:cRepo,sourceCommit:C};
  const cp=createSurveyCheckpoint({
    branch:'codex/survey-index',
    sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first,second],
    indexBlobSha:D,
  });
  assert.throws(()=>advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:1,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  }),{code:'SURVEY_CHECKPOINT_COMPLETION_NOT_VERIFIED'});
  const advanced=advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  });
  assert.equal(advanced.nextSequence,1);
  assert.equal(advanced.nextLedger.path,second.path);
});

test('checkpoint refuses skipped batches, changed ledger bytes and stale index CAS',()=>{
  const first={batch:76,path:'docs/b76.md',blobSha:L,repository:cRepo,sourceCommit:C};
  const cp=createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first],indexBlobSha:D,
  });
  const completion={sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C};
  assert.throws(()=>advanceSurveyCheckpoint(cp,{...completion,path:'docs/other.md'}),{code:'SURVEY_CHECKPOINT_OUT_OF_ORDER'});
  assert.throws(()=>advanceSurveyCheckpoint(cp,{...completion,previousIndexBlobSha:B}),{code:'SURVEY_CHECKPOINT_INDEX_CAS_MISMATCH'});
});

test('replaying an already committed exact ledger is a no-op; changed bytes are a conflict',()=>{
  const first={batch:76,path:'docs/b76.md',blobSha:L,repository:cRepo,sourceCommit:C};
  let cp=createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first],indexBlobSha:D,
  });
  cp=advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  });
  assert.equal(advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  }).status,'NOOP');
  assert.throws(()=>advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:D,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  }),{code:'SURVEY_CHECKPOINT_LEDGER_CHANGED'});
});

test('resume checks both current index blob and the immutable ledger manifest',()=>{
  const first={batch:76,path:'docs/b76.md',blobSha:L,repository:cRepo,sourceCommit:C};
  const cp=createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first],indexBlobSha:D,
  });
  assert.equal(verifyCheckpointResume(cp,D,[first]).nextLedger.path,first.path);
  assert.throws(()=>verifyCheckpointResume(cp,B,[first]),{code:'SURVEY_RESUME_INDEX_DRIFT'});
  assert.throws(()=>verifyCheckpointResume(cp,D,[{...first,blobSha:B}]),{code:'SURVEY_RESUME_MANIFEST_DRIFT'});
});


test('duplicate evidence from separate source commits preserves both provenance records',()=>{
  const one={...candidate(),status:'VERIFIED'};
  const two={...candidate({sourceCommit:D}),status:'VERIFIED'};
  const entries=mergeSurveyEntries([], [one,two]);
  assert.equal(entries.length,1);
  assert.deepEqual(entries[0].sourceCommits,[C,D].sort());
  assert.equal(entries[0].evidenceOccurrences.length,2);
  assert.deepEqual(entries[0].evidenceOccurrences.map(x=>x.sourceCommit).sort(),[C,D].sort());
});

test('checkpoint pins scalar and multi-source ledger commits across resume',()=>{
  const first={batch:76,path:'docs/b76.md',blobSha:L,repository:cRepo,sourceCommit:[D,C]};
  const cp=createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first],indexBlobSha:D,
  });
  assert.deepEqual(cp.ledgerManifest[0].sourceCommit,[C,D]);
  assert.equal(verifyCheckpointResume(cp,D,[{...first,sourceCommit:[C,D]}]).status,'READY');
  assert.throws(()=>verifyCheckpointResume(cp,D,[{...first,sourceCommit:C}]),{code:'SURVEY_RESUME_MANIFEST_DRIFT'});
  assert.throws(()=>createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[{...first,sourceCommit:[C,'invalid']}],indexBlobSha:D,
  }),{code:'SURVEY_SOURCE_COMMIT_INVALID'});
});

test('replayed completed ledger with a changed batch is not accepted as no-op',()=>{
  const first={batch:76,path:'docs/b76.md',blobSha:L,repository:cRepo,sourceCommit:C};
  let cp=createSurveyCheckpoint({
    branch:'codex/survey-index',sourceBaseCommit:C,
    baselineIndexShas:{controller:B,product:L},
    ledgerManifest:[first],indexBlobSha:D,
  });
  cp=advanceSurveyCheckpoint(cp,{
    sequence:0,batch:76,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  });
  assert.throws(()=>advanceSurveyCheckpoint(cp,{
    sequence:0,batch:77,path:first.path,blobSha:L,status:'VERIFIED',
    unresolvedCount:0,partial:false,previousIndexBlobSha:D,
    readbackIndexBlobSha:B,parentHeadSha:C,
  }),{code:'SURVEY_CHECKPOINT_LEDGER_CHANGED'});
});
