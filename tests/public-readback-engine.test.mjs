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


function employmentHistory() {
  const x=fixture('employment',[field('trend',true,'ordered-series-digest')]);
  for(const side of ['d1Row','apiResponse']) change(x,side,b=>{
    const d=b.domains[0], calculatedAt=date+'T12:00:00.000Z';
    d.lastCalculationEvent={calculatedAt};
    d.trend=[{label:'2026-01-01',value:30},{label:'2026-02-01',value:35},
      {label:date,value:42,pointKind:'R54_STORED_CALCULATION_EVENT_R1',calculatedAt}];
  });
  return x;
}
test('employment full history matches',()=>{
  const r=compare(employmentHistory());
  assert.equal(r.status,'PASS');
  assert.equal(r.fields[0].d1.value.count,3);
  assert.equal(r.fields[0].d1.value.firstDate,'2026-01-01');
});
for(const [name,mutate,expected] of [
  ['intermediate score',d=>d.trend[1].value=36,'MISMATCH'],
  ['missing intermediate',d=>d.trend.splice(1,1),'MISMATCH'],
  ['duplicate',d=>d.trend.splice(1,0,{...d.trend[0]}),'INVALID'],
  ['reversed',d=>d.trend.reverse(),'INVALID'],
  ['invalid day',d=>d.trend[0].label='2026-02-30','INVALID'],
  ['invalid score',d=>d.trend[0].value=101,'INVALID'],
  ['missing history',d=>delete d.trend,'MISSING'],
  ['oversized',d=>d.trend=Array(371).fill(d.trend[0]),'INVALID'],
  ['future date',d=>d.trend[0].label='2027-01-01','INVALID'],
  ['current score mismatch',d=>d.score=43,'INVALID'],
  ['event timestamp mismatch',d=>d.lastCalculationEvent.calculatedAt='2026-12-17T13:00:00.000Z','INVALID'],
  ['conflicting date aliases',d=>d.trend[0].date='2026-01-02','INVALID'],
  ['unknown kind',d=>d.trend[0].pointKind='UNKNOWN','INVALID'],
]) test('employment '+name,()=>{
  const x=employmentHistory();change(x,'apiResponse',b=>mutate(b.domains[0]));
  const r=compare(x);assert.equal(r.status,'FAIL');assert.equal(r.fields[0].status,expected);
});
test('employment date alias and private fields',()=>{
  const x=employmentHistory();change(x,'apiResponse',b=>{
    const p=b.domains[0].trend[0];p.date=p.label;delete p.label;p.privateToken='NEVER_RETURN_THIS';
  });
  const r=compare(x);assert.equal(r.status,'PASS');assert.ok(!JSON.stringify(r).includes('NEVER_RETURN_THIS'));
});


for(const value of [true,[123],{},' 123','1e3','0x10','0123',1.5,Number.MAX_SAFE_INTEGER+1])
 test('reject stored timestamp '+JSON.stringify(value),()=>{
  const x=fixture();x.d1Row.stored_at=value;
  assert.equal(compare(x).code,'D1_CURRENT_MISSING');
 });
test('accept canonical decimal stored timestamp',()=>{
 const x=fixture();x.d1Row.stored_at='123';
 assert.equal(compare(x).d1StoredAt,123);
});

function ratesHistory(){
 const x=fixture('rates',[field('score'),field('modelVersion'),field('trend',true,'ordered-series-digest'),field('trendLastDate'),field('trendLastScore'),field('week'),field('year',false)]);
 for(const side of ['d1Row','apiResponse'])change(x,side,b=>{
 const d=b.domains[0];d.modelVersion='RATE_R3';d.score=13.03779752471656;
 d.trend=Array.from({length:520},(_,i)=>({label:new Date(Date.parse('2026-12-12')-(519-i)*86400000).toISOString().slice(0,10),value:13.036809276007304}));
 d.scoreComparisons={week:-0.4,year:null};
 });
 return x;
}
test('rates accepts 520 observations with separate evaluation date and score',()=>{
 const r=compare(ratesHistory());assert.equal(r.status,'PARTIAL');
 assert.equal(r.fields[2].d1.value.count,520);assert.equal(r.fields[3].d1.value,'2026-12-12');
 assert.equal(r.fields[6].status,'MISSING');
});
for(const [name,mutate,expected] of [
 ['oversize',d=>d.trend.unshift({label:'2020-01-01',value:42}),'INVALID'],
 ['conflict',d=>d.trend[0].date='2020-01-01','INVALID'],
 ['future',d=>d.trend.at(-1).label='2027-01-01','INVALID'],
 ['changed score',d=>d.trend[0].value=14,'MISMATCH'],
])test('rates '+name,()=>{
 const x=ratesHistory();change(x,'apiResponse',b=>mutate(b.domains[0]));
 const r=compare(x);assert.equal(r.status,'FAIL');assert.equal(r.fields[2].status,expected);
});
