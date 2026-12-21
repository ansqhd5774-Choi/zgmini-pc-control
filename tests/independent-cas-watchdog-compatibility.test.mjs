import test from 'node:test';
import assert from 'node:assert/strict';
import {observeWatchdogRuntimeCompatibility as observe} from '../tools/independent-cas-install.mjs';
const identity={ownerVerified:true,installedBytesVerified:true,watchdogSha256:'a'.repeat(64),born:'original',binaryDigest:'b'.repeat(64)};
const probe=()=>({nodeVersion:'v24.19.0',registerHooksAvailable:true});
test('fixed executable compatibility is bounded and not in-process evidence',()=>{
 const x=observe({snapshot:()=>identity,probe});
 assert.equal(x.status,'COMPATIBLE');assert.equal(x.evidenceScope,'FIXED_EXECUTABLE_PROBE_NOT_IN_PROCESS');assert.equal(Object.hasOwn(x,'born'),false);
});
test('unsupported API remains incompatible',()=>assert.equal(observe({snapshot:()=>identity,probe:()=>({nodeVersion:'v22.14.0',registerHooksAvailable:false})}).status,'INCOMPATIBLE'));
test('identity drift, missing owner and probe failure fail closed',()=>{
 for(const key of ['born','binaryDigest','watchdogSha256']){
  let n=0;assert.equal(observe({snapshot:()=>n++?{...identity,[key]:'c'.repeat(64)}:identity,probe}).status,'UNKNOWN');
 }
 assert.equal(observe({snapshot:()=>({...identity,ownerVerified:false}),probe}).status,'UNKNOWN');
 assert.equal(observe({snapshot:()=>identity,probe:()=>{throw Error('probe')}}).status,'UNKNOWN');
});
