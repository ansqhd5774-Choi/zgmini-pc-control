import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectResults,validate,EXPECTED_SOURCE,readLimitedBody,TITLE,SCHEMA} from './inflation19-public-runtime-readonly-once.mjs';
const ids=['1','3','4','5','6','7','8','9','10','11','12','13','14','18','19','21','25','26','31'];
const base={schemaVersion:'inflation-causal-public-19-r1-v1',sourceVersion:EXPECTED_SOURCE,status:'READY',score:null,
 indicators:ids.map(id=>({id,status:'READY',value:0,previousValue:1,observationDate:'2026-09-01',history:[]}))};
const market={domains:[{id:'inflation',indicators:[1,2,3,4]}]};
const html='<h2>물가 관련 지표 (원자료 19개 · 기존 평가 4개)</h2><span>ECONOMIC INDICATORS</span><th>기준</th><th>이전</th><th>현재</th><tr>수집 원자료 19개 · 연구용</tr><tr data-research-input="research-1"><td>원유↑ · 에너지원가↑</td></tr><tr data-research-input="research-31"></tr>';
test('Public Owner runtime request accepts only exact repository, owner, sender, author and Main ref',()=>{
 const id='123e4567-e89b-42d3-a456-426614174000';
 const event={action:'opened',repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',
  private:false,id:1442936296,owner:{id:327938088}},
  sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{number:311,user:{login:'ansqhd5774-Choi',id:327938088},title:TITLE,
   body:JSON.stringify({schema:SCHEMA,operation:'public-api-and-page-readonly-once',
    requestId:'pc-infl19-public-check-'+id,chatId:'chat-'+id})}};
 const env={GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
  GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',
  GITHUB_RUN_ATTEMPT:'1',GITHUB_REF:'refs/heads/main'};
 assert.ok(validate(event,env).requestId);
 const forged=structuredClone(event);forged.sender.id=99;
 assert.throws(()=>validate(forged,env));
 assert.throws(()=>validate(event,{...env,GITHUB_REF:'refs/heads/feature'}));
});
test('19 distinct ready inputs and original 4 independent rows remain',()=>{
 const r=inspectResults(base,market,html);assert.equal(r.status,'PASS');assert.equal(r.ready,19);assert.equal(r.existingScoreRows,4);
});
test('fail closed if missing input, wrong lineage or changed original score rows',()=>{
 assert.throws(()=>inspectResults({...base,status:'PARTIAL'},market,html));
 assert.throws(()=>inspectResults({...base,sourceVersion:'fake'},market,html));
 assert.throws(()=>inspectResults({...base,indicators:base.indicators.slice(1)},market,html));
 assert.throws(()=>inspectResults(base,{domains:[{id:'inflation',indicators:[1,2,3]}]},html));
});
test('HTTP alone is not browser confirmation when HTML markers missing',()=>{
 assert.equal(inspectResults(base,market,'no title').status,'PARTIAL');
 assert.equal(inspectResults(base,market,html.replace('data-research-input="research-1"','data-stale-row="research-1"')).status,'PARTIAL');
 assert.equal(inspectResults(base,market,html.replace('원유↑ · 에너지원가↑','기존 일반 안내')).status,'PARTIAL');
 assert.equal(inspectResults(base,market,html.replace('<th>이전</th>','<th>이전 원값</th>')).status,'PARTIAL');
});

test('bounded body rejects misleading content length and oversized streamed data',async()=>{
 const claimed=new Response('small',{headers:{'content-length':'1000'}});
 await assert.rejects(()=>readLimitedBody(claimed,64,'INPUTS'),/INFL19_PUBLIC_INPUTS_BODY_LIMIT/);
 const oversized=new Response('x'.repeat(80));
 await assert.rejects(()=>readLimitedBody(oversized,64,'SCORE'),/INFL19_PUBLIC_SCORE_BODY_LIMIT/);
 const valid=new Response('ok');
 assert.equal(await readLimitedBody(valid,64,'HTML'),'ok');
});
