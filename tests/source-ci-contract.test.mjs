import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_SOURCE_CI,matchesLegacySourceCI} from '../ci-approval/source-ci-contract.mjs';
const head='a'.repeat(40);
const run={id:1,workflow_id:LEGACY_SOURCE_CI.id,path:LEGACY_SOURCE_CI.path,event:'pull_request',status:'completed',conclusion:'success',repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},head_repository:{id:1442936296},head_sha:head};
test('exact historical evidence',()=>assert.equal(matchesLegacySourceCI(run,head),true));
for(const [key,value] of Object.entries({id:0,workflow_id:42,path:'other.yml',event:'push',status:'queued',conclusion:'failure',head_repository:{id:42},repository:{id:42},head_sha:'b'.repeat(40)}))test('reject '+key,()=>assert.equal(matchesLegacySourceCI({...run,[key]:value},head),false));
test('reject absent run',()=>assert.equal(matchesLegacySourceCI(null,head),false));
test('reject malformed head',()=>assert.equal(matchesLegacySourceCI(run,'bad'),false));
