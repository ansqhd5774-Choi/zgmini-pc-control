import test from 'node:test';
import assert from 'node:assert/strict';
import {runOperation} from '../controller/operations.mjs';

test('retired Alpaca operation cannot reach local data or provider execution',async()=>{
 const result=await runOperation({operation:'alpaca-quota-readonly'},{get dataRoot(){return undefined;},queryTask(){throw Error('unexpected task access');}});
 assert.deepEqual(result,{status:'BLOCKED',code:'PROVIDER_REMOVED_ALPACA_REQUEST_DENIED',operationalWrites:0,providerCalls:0,d1Writes:0});
});
