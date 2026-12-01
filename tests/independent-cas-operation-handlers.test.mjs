import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createIndependentCasOperationHandlers} from '../tools/independent-cas-operation-handlers.mjs';

test('handler factory exposes only the four registered operation handlers',()=>{
 const handlers=createIndependentCasOperationHandlers({maintenance:'C:/maintenance',controlRoot:'C:/control',observe:()=>({status:'PASS'}),isAlive:()=>true,policy:{},io:{},readAcl:()=>({}),run:()=>{}});
 assert.deepEqual(Object.keys(handlers).sort(),['CAS','CONTROLLER_B','WRITER_INSTALL','WRITER_REFRESH']);
 assert.equal(Object.isFrozen(handlers),true);
});
test('CAS handler receives injected request identity and paths',async()=>{
 let args;
 const handlers=createIndependentCasOperationHandlers({maintenance:'C:/maintenance',env:{APPDATA:'C:/Users/test/AppData/Roaming'},observe:x=>(args=x,{status:'PASS'}),isAlive:()=>true});
 const result=await handlers.CAS({request:{operation:'operating-policy-cas-readonly'},identity:{owner:7}});
 assert.equal(result.status,'PASS');
 assert.equal(args.identity.owner,7);
 assert.equal(args.root,'C:/maintenance');
 assert.equal(args.startup,path.join('C:/Users/test/AppData/Roaming','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'));
});
