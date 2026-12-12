import test from 'node:test';
import assert from 'node:assert/strict';

import {
 developmentTerminationUncertain
} from '../controller/engine.mjs';

const operation='cline-development-proposal';

const unknown={
 status:'STATE_UNKNOWN',
 code:'DEV_HOST_TERMINATION_UNVERIFIED',
 terminationVerified:false,
 hostPid:1234
};

test('01 nested development termination unknown',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,unknown),
  true
 );
});

test('02 unrelated operation unchanged',()=>{
 assert.equal(
  developmentTerminationUncertain('core-status',unknown),
  false
 );
});

test('03 successful result does not retain recovery',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,{
   status:'PASS',
   code:'DEV_PATCH_PROPOSAL_READY',
   terminationVerified:true
  }),
  false
 );
});

test('04 verified failure does not retain recovery',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,{
   status:'FAIL',
   code:'DEV_HOST_FAILED',
   terminationVerified:true
  }),
  false
 );
});

test('05 ordinary approval rejection unchanged',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,{
   status:'BLOCKED',
   code:'DEV_APPROVAL_STAGE_UNVERIFIED'
  }),
  false
 );
});

test('06 unrelated unknown result unchanged',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,{
   ...unknown,
   code:'SOURCE_READ_FAILED'
  }),
  false
 );
});

test('07 absent result unchanged',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,null),
  false
 );
});

test('08 termination verification must be explicit',()=>{
 assert.equal(
  developmentTerminationUncertain(operation,{
   ...unknown,
   terminationVerified:undefined
  }),
  false
 );
});