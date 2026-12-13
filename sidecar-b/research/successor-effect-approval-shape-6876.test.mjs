import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {EFFECT_SCHEMA,REQUEST_SCHEMA,REPOSITORY,TARGET,projectEffectRequest,projectEffectManifest,projectApprovedCandidate} from './successor-effect-approval-shape-6876.mjs';
import {V3} from './v3-preimage-6876.mjs';
const now=1_800_000_000_000;
const bytes=Buffer.from('isolated research candidate');
const sha=b=>createHash('sha256').update(b).digest('hex');
const control='a'.repeat(40);
const manifest=()=>({
 schema:EFFECT_SCHEMA,approvalStatus:'DRAFT_FOR_INDEPENDENT_REVIEW',
 requestId:'123e4567-e89b-42d3-a456-426614174000',repository:REPOSITORY,
 effect:'REPLACE_ARCHIVE_RUN_SOURCE_ONLY',target:TARGET,beforeSha256:V3,
 afterSha256:sha(bytes),rollbackSha256:V3,candidateCommit:control,
 candidateSourceSha:'b'.repeat(40),installedHead:'c'.repeat(40),
 installedConfigSource:'c'.repeat(40),taskDefinitionSha256:'d'.repeat(64),
 wrapperSha256:'e'.repeat(64),expiresAtMs:now+60_000,runCount:1,
 allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,allowTaskChanges:false
});
const block=r=>assert.equal(r.status,'BLOCKED');
test('valid manifest is draft-only and never authorizes effect',()=>{
 assert.deepEqual(projectEffectManifest(manifest(),control,now),
  {status:'DRAFT_SHAPE_VALID',effectAuthorized:false});
});
test('exact request plus byte-pinned draft remains non-authorizing',()=>{
 const m=manifest(),raw=Buffer.from(JSON.stringify(m));
 const q={schema:REQUEST_SCHEMA,requestId:m.requestId,repository:REPOSITORY,
  effectManifestPath:'approvals/archive-successor/review-6876.json',
  effectManifestSha256:sha(raw),controlHead:control};
 assert.equal(projectEffectRequest(q,raw,control).status,'DRAFT_REQUEST_SHAPE_VALID');
 assert.equal(projectEffectRequest(q,raw,control).effectAuthorized,false);
});
for(const [field,value] of [
 ['schema','ZGMINI_CNN_SIDECAR_ONEFILE_B_V3'],['approvalStatus','APPROVED'],
 ['repository','other/repo'],['effect','ARBITRARY_COMMAND'],['target','C:\\other'],
 ['beforeSha256','f'.repeat(64)],['rollbackSha256','f'.repeat(64)],
 ['afterSha256',V3],['candidateCommit','bad'],['candidateSourceSha','bad'],
 ['installedHead','bad'],['installedConfigSource','f'.repeat(40)],
 ['taskDefinitionSha256','bad'],['wrapperSha256','bad'],['runCount',2],
 ['allowProviderCalls',true],['allowDbChanges',true],['allowD1Writes',true],
 ['allowTaskChanges',true]
])test('manifest rejects '+field,()=>{
 const m=manifest();m[field]=value;block(projectEffectManifest(m,control,now));
});
test('manifest rejects extra fields',()=>{
 const m=manifest();m.operatorOverride=true;block(projectEffectManifest(m,control,now));
});
test('manifest rejects expired approval',()=>{
 const m=manifest();m.expiresAtMs=now;block(projectEffectManifest(m,control,now));
});
test('manifest rejects excessive lifetime',()=>{
 const m=manifest();m.expiresAtMs=now+86_400_001;block(projectEffectManifest(m,control,now));
});
test('manifest requires candidate commit to equal immutable control head',()=>{
 block(projectEffectManifest(manifest(),'f'.repeat(40),now));
});
test('request rejects legacy V3 request schema',()=>{
 const m=manifest(),raw=Buffer.from(JSON.stringify(m));
 const q={schema:'ZGMINI_CNN_SIDECAR_ONEFILE_B_REQUEST_V1',requestId:m.requestId,
 repository:REPOSITORY,effectManifestPath:'approvals/archive-successor/r.json',
 effectManifestSha256:sha(raw),controlHead:control};
 block(projectEffectRequest(q,raw,control));
});
test('request rejects wrong repository/path/head or extra keys',()=>{
 const m=manifest(),raw=Buffer.from(JSON.stringify(m));
 const q={schema:REQUEST_SCHEMA,requestId:m.requestId,repository:REPOSITORY,
 effectManifestPath:'approvals/archive-successor/r.json',effectManifestSha256:sha(raw),controlHead:control};
 for(const [k,v] of [['repository','fork/repo'],['effectManifestPath','../manifest.json'],['controlHead','f'.repeat(40)]])
  block(projectEffectRequest({...q,[k]:v},raw,control));
 block(projectEffectRequest({...q,unexpected:true},raw,control));
});
test('request rejects altered manifest bytes',()=>{
 const m=manifest(),raw=Buffer.from(JSON.stringify(m));
 const q={schema:REQUEST_SCHEMA,requestId:m.requestId,repository:REPOSITORY,
 effectManifestPath:'approvals/archive-successor/r.json',effectManifestSha256:sha(raw),controlHead:control};
 block(projectEffectRequest(q,Buffer.from('altered'),control));
});
test('request rejects mismatched request identity',()=>{
 const m=manifest(),raw=Buffer.from(JSON.stringify(m));
 const q={schema:REQUEST_SCHEMA,requestId:'123e4567-e89b-42d3-a456-426614174001',
 repository:REPOSITORY,effectManifestPath:'approvals/archive-successor/r.json',
 effectManifestSha256:sha(raw),controlHead:control};
 block(projectEffectRequest(q,raw,control));
});
test('candidate bytes must exactly match draft after hash',()=>{
 assert.equal(projectApprovedCandidate(manifest(),bytes,control,now).status,'DRAFT_BYTES_MATCH');
 block(projectApprovedCandidate(manifest(),Buffer.from('tampered'),control,now));
});
test('non-buffer and oversized candidate bytes block',()=>{
 block(projectApprovedCandidate(manifest(),'candidate',control,now));
 block(projectApprovedCandidate(manifest(),Buffer.alloc(131073),control,now));
});
test('existing production V3 manifest is not a successor effect approval',()=>{
 const old={schema:'ZGMINI_CNN_SIDECAR_ONEFILE_B_V3',status:'APPROVED_B',requestId:'123e4567-e89b-42d3-a456-426614174000',target:TARGET};
 block(projectEffectManifest(old,control,now));
});
test('nothing here grants approval even for structurally valid drafts',()=>{
 const result=projectApprovedCandidate(manifest(),bytes,control,now);
 assert.equal(result.effectAuthorized,false);
});
