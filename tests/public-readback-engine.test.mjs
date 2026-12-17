import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { comparePublicReadback as compare } from '../controller/public-readback-engine.mjs';
const field = (id, required=true, operator='equal') => ({id,required,operator});
const date='2026-12-17';
function fixture(target='consumption', fields=[field('score'),field('asOfDate')]) {
  const specBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target,fields}));
  const domain={id:target,status:'READY',score:42,privateToken:'NEVER_RETURN_THIS',
    methodologyVersion:target==='consumption'?'CONSUMPTION_R65':'EMPLOYMENT_R54_STORED_4FACTOR_R1',
    trend:[{date,value:42,privateToken:'NEVER_RETURN_THIS'}]};
  const body={status:'SUCCESS',asOfDate:date,domains:[domain]};
  return {specBytes,expectedSha256:createHash('sha256').update(specBytes).digest('hex'),
    d1Row:{stored_at:123,body:JSON.stringify(body)},apiResponse:{httpStatus:200,body:JSON.stringify(body)}};
}
function change(input, side, mutate) {
  const obj=JSON.parse(input[side].body);mutate(obj);input[side].body=JSON.stringify(obj);
}
for(const target of ['consumption','employment']) test('matching '+target,()=>{
  const result=compare(fixture(target));
  assert.equal(result.status,'PASS');
  assert.equal(result.operationalWrites,0);
  assert.ok(!JSON.stringify(result).includes('NEVER_RETURN_THIS'));
});
test('score mismatch',()=>{const x=fixture();change(x,'apiResponse',b=>b.domains[0].score=43);assert.equal(compare(x).status,'FAIL');});
test('invalid score',()=>{const x=fixture();change(x,'apiResponse',b=>b.domains[0].score=101);assert.equal(compare(x).fields[0].status,'INVALID');});
for(const required of [true,false]) test('both missing required='+required,()=>{
  const x=fixture('consumption',[field('score',required)]);
  for(const side of ['d1Row','apiResponse']) change(x,side,b=>delete b.domains[0].score);
  assert.equal(compare(x).status,required?'FAIL':'PARTIAL');
});
for(const id of ['privateToken','constructor','toString']) test('reject '+id,()=>{
  assert.equal(compare(fixture('consumption',[field(id)])).code,'FIELD_NOT_APPROVED');
});
test('wrong operator',()=>assert.equal(compare(fixture('consumption',[field('score',true,'ordered-series-digest')])).code,'FIELD_NOT_APPROVED'));
test('chart projection and digest',()=>{
  const x=fixture('consumption',[field('trend',true,'ordered-series-digest')]);
  const r=compare(x);assert.equal(r.status,'PASS');
  assert.equal(r.fields[0].d1.value.count,1);
  assert.ok(!JSON.stringify(r).includes('NEVER_RETURN_THIS'));
  change(x,'apiResponse',b=>b.domains[0].trend[0].value=43);
  assert.equal(compare(x).status,'FAIL');
});
test('duplicate chart date',()=>{
  const x=fixture('consumption',[field('trend',true,'ordered-series-digest')]);
  change(x,'apiResponse',b=>b.domains[0].trend.push({...b.domains[0].trend[0]}));
  assert.equal(compare(x).fields[0].status,'INVALID');
});
test('duplicate domain',()=>{const x=fixture();change(x,'apiResponse',b=>b.domains.push(b.domains[0]));assert.equal(compare(x).code,'PUBLIC_BODY_INVALID');});
test('non-200 response',()=>{const x=fixture();x.apiResponse.httpStatus=503;assert.equal(compare(x).code,'API_UNAVAILABLE');});
test('oversized response',()=>{const x=fixture();x.apiResponse.body=' '.repeat(2000001);assert.equal(compare(x).code,'PUBLIC_BODY_INVALID');});
test('invalid stored timestamp',()=>{const x=fixture();x.d1Row.stored_at=0;assert.equal(compare(x).code,'D1_CURRENT_MISSING');});
test('unapproved spec digest',()=>{const x=fixture();x.expectedSha256='0'.repeat(64);assert.equal(compare(x).code,'SHA256_MISMATCH');});
