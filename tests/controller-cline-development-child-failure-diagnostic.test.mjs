import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classifyDevelopmentChildFailure
} from '../controller/operations.mjs';

test('preserves allowlisted SDK setup and invocation failures',()=>{
  for(const code of [
    'SDK_DIRECTORY_INVALID',
    'SDK_FILE_SET_MISMATCH',
    'SDK_HASH_MISMATCH',
    'SDK_IMPORT_FAILED',
    'SDK_HOST_TELEMETRY_NOT_DISABLED',
    'SDK_LOAD_FAILED',
    'SDK_AGENT_CONSTRUCTION_FAILED',
    'SDK_RUN_FAILED',
    'SDK_EVALUATION_FAILED',
    'INVALID_ADAPTER_INPUT',
    'INVALID_SOURCE_SNAPSHOT',
    'INVALID_SOURCE_FILE',
    'PROMPT_SIZE_LIMIT',
    'INPUT_READ_FAILED',
    'INVALID_CHILD_ARGUMENTS',
    'CHILD_FAILED',
    'OUTPUT_LIMIT'
  ]){
    assert.equal(
      classifyDevelopmentChildFailure({status:'FAILED',code}),
      code
    );
  }
});

test('preserves allowlisted bounded adapter rejection codes',()=>{
  for(const code of [
    'CLINE_JSON_INVALID',
    'CLINE_TOOL_EVENT',
    'CLINE_RESULT_MISMATCH',
    'CLINE_PATCH_JSON_INVALID',
    'SDK_TRANSCRIPT_INVALID',
    'SDK_TRANSCRIPT_MISMATCH'
  ]){
    assert.equal(
      classifyDevelopmentChildFailure({status:'ADAPTER_REJECTED',code}),
      code
    );
  }
});

test('unknown child states and arbitrary errors remain generic',()=>{
  for(const child of [
    null,
    {},
    {status:'PASS',code:'SDK_RUN_FAILED'},
    {status:'FAILED',code:'ARBITRARY_SECRET_OR_PATH'},
    {status:'ADAPTER_REJECTED',code:'UNKNOWN'},
    {status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'}
  ]){
    assert.equal(
      classifyDevelopmentChildFailure(child),
      'DEV_CHILD_RESULT_NOT_AUTHORIZED'
    );
  }
});
