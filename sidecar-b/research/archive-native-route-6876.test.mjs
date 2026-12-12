import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveDispatchPlan as plan,archiveDispatchResult as result} from './archive-native-route-6876.mjs';
for(const launchMode of ['LEGACY','NATIVE','UNKNOWN',undefined]){
 for(const retirementApproved of [true,false]){
  test('route '+launchMode+' '+retirementApproved,()=>{
   const p=plan({launchMode,retirementApproved});
   assert.equal(p.action,launchMode==='NATIVE'&&retirementApproved?'RETIRE_ARCHIVE':'RUN_LEGACY_ARCHIVE');
  });
 }
}
for(const coreExit of [0,1,2,267009]){
 for(const archiveExit of [0,2]){
  test('legacy exits '+coreExit+' '+archiveExit,()=>{
   assert.equal(result({plan:plan({launchMode:'LEGACY'}),coreExit,archiveExit}).exitCode,coreExit||archiveExit);
  });
 }
 test('native retirement preserves core exit '+coreExit,()=>{
  assert.deepEqual(result({plan:plan({launchMode:'NATIVE',retirementApproved:true}),coreExit}),{status:'RETIRED',exitCode:coreExit});
 });
}
test('unknown core cannot become success',()=>assert.equal(result({plan:plan({launchMode:'NATIVE',retirementApproved:true}),coreExit:null}).exitCode,1));
test('unknown archive cannot become success',()=>assert.equal(result({plan:plan({launchMode:'LEGACY'}),coreExit:0}).exitCode,1));
test('unknown plan cannot become success',()=>assert.equal(result({coreExit:0}).exitCode,1));
test('unrelated business status cannot change retirement routing',()=>{
 assert.deepEqual(plan({launchMode:'NATIVE',retirementApproved:true,allBusinessDataVerified:false}),plan({launchMode:'NATIVE',retirementApproved:true}));
});
