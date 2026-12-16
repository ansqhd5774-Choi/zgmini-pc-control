import test from 'node:test';
import assert from 'node:assert/strict';
import {compareW05BuildActiveCandidate as compare} from '../controller/w05-build-active-version-parity.mjs';
const sha='50511618c76fc1da69ade646e0226ad169bbe025';
const one='7a3c3762-c0d6-4e18-8e69-0677f7956a42';
const two='f115f82d-e0e5-4f31-9000-fbb9bbc467ae';
const check={repository:'ansqhd5774-Choi/zgmini',head_sha:sha,name:'Workers Builds: zgmini-migration-candidate-r5',status:'completed',conclusion:'success',versionIds:[one]};
const active={status:'PASS',code:'CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED',deploymentIdentityVerified:true,domainVerified:true,activeVersions:[{versionId:one,percentage:100}]};
const run=(overrides={})=>compare({expectedSha:sha,checkRuns:[check],activeReport:active,...overrides});
test('candidate match is not authenticated production proof',()=>{assert.deepEqual(run(),{status:'MATCH',reason:'STRUCTURAL_CANDIDATE_ONLY'});});
test('different active version yields candidate mismatch',()=>assert.equal(run({activeReport:{...active,activeVersions:[{versionId:two,percentage:100}]}}).status,'MISMATCH'));
for(const [name,value] of [['empty',[]],['multiple',[check,check]],['not array',null]])test('reject '+name+' checks',()=>assert.equal(run({checkRuns:value}).status,'UNKNOWN'));
for(const patch of [{head_sha:'0'.repeat(40)},{repository:'attacker/repo'},{name:'Some other check'},{status:'in_progress'},{conclusion:'failure'},{versionIds:[]},{versionIds:[one,two]},{versionIds:['invalid']}])test('reject incomplete check '+JSON.stringify(patch),()=>assert.equal(run({checkRuns:[{...check,...patch}]}).status,'UNKNOWN'));
for(const patch of [{status:'STATE_UNKNOWN'},{domainVerified:false},{activeVersions:[]},{activeVersions:[{versionId:one,percentage:50},{versionId:two,percentage:50}]},{activeVersions:[{versionId:one,percentage:99}]},{activeVersions:[{percentage:100}]},{activeVersions:[{}]}])test('reject incomplete active '+JSON.stringify(patch),()=>assert.equal(run({activeReport:{...active,...patch}}).status,'UNKNOWN'));
test('reject malformed SHA',()=>assert.equal(run({expectedSha:'invalid'}).status,'UNKNOWN'));
test('never emit account, token, cloudflare version or source SHA',()=>{const x=JSON.stringify(run());for(const s of [sha,one,'secret-token','account'])assert.equal(x.includes(s),false);});

import {normalizeW05CloudflareChecks} from '../controller/w05-build-active-version-parity.mjs';
const raw={total_count:1,check_runs:[{name:check.name,head_sha:sha,app:{id:85455,slug:'cloudflare-workers-and-pages'},
 status:'completed',conclusion:'success',output:{summary:'Build ID: [72d0659d-f365-4be8-a074-af8bfb83c53d](https://example.invalid/build)\nScript: zgmini-migration-candidate-r5\nVersion ID: '+one+'\n'}}]};
test('normalize distinct exact Cloudflare Version ID, never Build ID',()=>{
 const value=normalizeW05CloudflareChecks({expectedSha:sha,checkResponse:raw});
 assert.deepEqual(value[0].versionIds,[one]);
 assert.equal(compare({expectedSha:sha,checkRuns:value,activeReport:active}).status,'MATCH');
});
for(const patch of [
 {app:{id:15368,slug:'github-actions'}},
 {head_sha:'0'.repeat(40)}, {status:'in_progress'},
 {output:{summary:'Build ID: '+one}}, {output:{summary:'Version ID: '+one+'\nVersion ID: '+two+'\n'}},
 {output:{summary:'Version ID: 72d0659d-f365-4be8-a074-af8bfb83c53d\nVersion ID: '+one+'\n'}}
])test('reject untrusted/ambiguous raw Cloudflare Check '+JSON.stringify(patch),()=>{
 const value=normalizeW05CloudflareChecks({expectedSha:sha,checkResponse:{total_count:1,check_runs:[{...raw.check_runs[0],...patch}]}});
 assert.equal(value.length,0);
});
test('reject truncated and duplicate check-run lists',()=>{
 assert.equal(normalizeW05CloudflareChecks({expectedSha:sha,checkResponse:{total_count:2,check_runs:raw.check_runs}}).length,0);
 assert.equal(normalizeW05CloudflareChecks({expectedSha:sha,checkResponse:{total_count:2,check_runs:[...raw.check_runs,...raw.check_runs]}}).length,0);
});
