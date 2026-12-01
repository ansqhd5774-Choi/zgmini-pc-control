import test from 'node:test';
import assert from 'node:assert/strict';
import {independentCasObservationRoute,independentCasOperationRoutes} from '../tools/independent-cas-operation-router.mjs';

test('operation registry routes each supported operation to one isolated handler',()=>{
 assert.deepEqual(independentCasOperationRoutes(),{
  'operating-policy-cas-readonly':'CAS',
  'controller-b-policy-readonly':'CONTROLLER_B',
  'writer-install-preimage-readonly':'WRITER_INSTALL',
  'writer-bundle-refresh-preimage-readonly':'WRITER_REFRESH'
 });
});
test('unknown, malformed, and prototype keys are rejected',()=>{
 for(const value of ['unknown',null,undefined,{},'__proto__','constructor','toString'])
  assert.equal(independentCasObservationRoute(value),null);
});
test('route registry cannot be mutated through returned snapshot',()=>{
 const routes=independentCasOperationRoutes();
 assert.throws(()=>{routes['unknown']='CAS';},TypeError);
 assert.equal(independentCasObservationRoute('unknown'),null);
});
