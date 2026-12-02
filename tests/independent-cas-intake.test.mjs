import test from 'node:test';
import assert from 'node:assert/strict';
import {admitIndependentCas} from '../tools/independent-cas-intake.mjs';
const body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)});
const repository={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'};
const issue={number:1,user:{id:327938088,login:'ansqhd5774-Choi'},state:'open',title:'pc-independent-cas-readonly',body};
const input={repository,issue,readerVerified:true};
test('authenticated fixed request admitted without authority',()=>{const r=admitIndependentCas(input);assert.equal(r.accepted,true);assert.equal(r.executionAuthorized,false);});
for(const [name,patch] of Object.entries({wrongOwner:{user:{id:1,login:issue.user.login}},wrongLogin:{user:{id:issue.user.id,login:'other'}},closed:{state:'closed'},title:{title:'other'},pr:{pull_request:{}},number:{number:0},malformed:{body:'{'},extra:{body:JSON.stringify({...JSON.parse(body),command:'unexpected'})},oversized:{body:' '.repeat(2049)}})){
 test('reject '+name,()=>assert.equal(admitIndependentCas({...input,issue:{...issue,...patch}}).accepted,false));
}
test('reject wrong repository id',()=>assert.equal(admitIndependentCas({...input,repository:{...repository,id:1}}).accepted,false));
test('reject wrong repository name',()=>assert.equal(admitIndependentCas({...input,repository:{...repository,full_name:'other/repo'}}).accepted,false));
test('reject unverified reader',()=>assert.equal(admitIndependentCas({...input,readerVerified:false}).accepted,false));
