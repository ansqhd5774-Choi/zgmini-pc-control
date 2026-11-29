import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_SOURCE_CI,matchesLegacySourceCI,matchesCandidateSourceCI} from '../ci-approval/source-ci-contract.mjs';
const head='a'.repeat(40);
const run={id:1,workflow_id:LEGACY_SOURCE_CI.id,path:LEGACY_SOURCE_CI.path,event:'pull_request',status:'completed',conclusion:'success',repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},head_repository:{id:1442936296},head_sha:head};
test('exact historical evidence',()=>assert.equal(matchesLegacySourceCI(run,head),true));
for(const [key,value] of Object.entries({id:0,workflow_id:42,path:'other.yml',event:'push',status:'queued',conclusion:'failure',head_repository:{id:42},repository:{id:42},head_sha:'b'.repeat(40)}))test('reject '+key,()=>assert.equal(matchesLegacySourceCI({...run,[key]:value},head),false));
test('reject absent run',()=>assert.equal(matchesLegacySourceCI(null,head),false));
test('reject malformed head',()=>assert.equal(matchesLegacySourceCI(run,'bad'),false));

const candidate={id:42,path:'.github/workflows/candidate.yml'};
const candidateRun={...run,workflow_id:candidate.id,path:candidate.path};
test('candidate identity matches without granting authority',()=>assert.equal(matchesCandidateSourceCI(candidateRun,head,candidate),true));
test('missing candidate contract fails closed',()=>assert.equal(matchesCandidateSourceCI(candidateRun,head,null),false));
test('legacy cannot be registered as candidate',()=>assert.equal(matchesCandidateSourceCI(run,head,LEGACY_SOURCE_CI),false));
test('candidate rejects wrong head',()=>assert.equal(matchesCandidateSourceCI(candidateRun,'b'.repeat(40),candidate),false));
test('candidate rejects wrong path',()=>assert.equal(matchesCandidateSourceCI({...candidateRun,path:'other.yml'},head,candidate),false));
