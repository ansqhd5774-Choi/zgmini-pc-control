import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isLegacyLedgerVerified as verify} from '../agent-handoff/legacy-ledger-contract.mjs';
const policy={number:1743,owner:'owner',marker:'<!-- ledger -->'};
const valid={number:1743,state:'open',user:{login:'owner'},body:'<!-- ledger -->',comments:0};
test('historical ledger identity remains fail closed',()=>{
  assert.equal(verify(valid,policy),true);
  for(const bad of [null,{...valid,state:'closed'},{...valid,number:1744},{...valid,user:{login:'other'}},{...valid,body:'wrong'},{...valid,pull_request:{}}])
    assert.equal(verify(bad,policy),false);
});
test('deep ledger comment count is independently required',()=>{
  const strict={...policy,requireCommentCount:true};
  assert.equal(verify(valid,strict),true);
  for(const comments of [undefined,-1,1.5,'0']) assert.equal(verify({...valid,comments},strict),false);
});
