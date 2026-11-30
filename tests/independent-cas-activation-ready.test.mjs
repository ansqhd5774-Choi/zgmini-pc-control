import test from 'node:test';import assert from 'node:assert/strict';
import {activationReady} from '../tools/independent-cas-install.mjs';
const now=Date.now(),good={pid:101,state:'PAUSED',standbyReadyCount:2,standbyRole:'READY',secondStandbyRole:'READY',standbyPid:102,secondStandbyPid:103,at:new Date(now).toISOString()};
const alive=p=>[101,102,103].includes(p);
test('guarded READY2 is PAUSED and released runtime must become HEALTHY',()=>{
 assert.equal(activationReady(good,101,true,alive,now),true);
 assert.equal(activationReady(good,101,false,alive,now),false);
 assert.equal(activationReady({...good,state:'HEALTHY'},101,false,alive,now),true);
 assert.equal(activationReady({...good,state:'HEALTHY'},101,true,alive,now),false);
});
test('stale status, lost standby, duplicate process and changed owner cannot release guard',()=>{
 for(const patch of [{at:new Date(now-30001).toISOString()},{standbyRole:'STARTING'},{standbyPid:103},{pid:104},{secondStandbyPid:104},{at:new Date(now+1).toISOString()}])assert.equal(activationReady({...good,...patch},101,true,alive,now),false);
});
