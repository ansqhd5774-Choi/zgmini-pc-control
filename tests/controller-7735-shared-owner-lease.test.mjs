import test from 'node:test';
import assert from 'node:assert/strict';
import {create7735SharedOwnerLease} from '../tools/controller-7735-shared-owner-lease.mjs';

const owner={pid:process.pid,nonce:'00000000-0000-4000-8000-202612160001'};
function fixture({busy=false,approvalDenied=false,foreign=false,unknown=false}={}){
 const calls=[],state={held:busy,recoveryRequired:false,ownerPid:busy?77:null};
 const reservation={
  acquire(){calls.push('reserve');if(approvalDenied)throw Error('OWNER_DENIED');},
  assertOwned(){calls.push('reservationCAS');return true;},
  release({retain}){calls.push('reservationRelease:'+retain);}
 };
 const lease=create7735SharedOwnerLease({
  reservation,
  readInstall:()=>{calls.push('readLock');if(unknown)throw Error('STATUS_UNAVAILABLE');
   return {...state};},
  acquireInstall:(_root,name,params)=>{
   calls.push('installAcquire');assert.equal(name,'controller-install');
   assert.equal(params.purpose,'controller-update');
   state.held=true;state.ownerPid=foreign?77:owner.pid;
   return {owner,
    release(){calls.push('installRelease');state.held=false;state.ownerPid=null;},
    holdForRecovery(){calls.push('holdForRecovery');state.recoveryRequired=true;}
   };
  }
 });
 return {lease,state,calls};
}
test('successful admission attests both leases and only existing nonce-safe release closes install lane',()=>{
 const {lease,calls,state}=fixture();
 lease.acquire();assert.equal(lease.assertOwned(),true);
 lease.release({retain:false});
 assert.equal(state.held,false);
 assert.equal(calls.includes('installRelease'),true);
 assert.equal(calls.includes('reservationRelease:false'),true);
});
test('pre-existing receiver installation blocks without overwriting shared lease',()=>{
 const {lease,calls,state}=fixture({busy:true});
 assert.throws(()=>lease.acquire(),/ARCHIVE_INSTALL_LEASE_NOT_IDLE/);
 assert.equal(state.held,true);
 assert.equal(calls.includes('installAcquire'),false);
 assert.equal(calls.includes('reservationRelease:false'),true);
});
test('owner admission denial never reaches install lock read or mutation',()=>{
 const {lease,calls}=fixture({approvalDenied:true});
 assert.throws(()=>lease.acquire(),/OWNER_DENIED/);
 assert.deepEqual(calls,['reserve']);
});
test('foreign lock owner after acquisition retains recovery claim rather than releasing',()=>{
 const {lease,calls,state}=fixture({foreign:true});
 assert.throws(()=>lease.acquire(),/ARCHIVE_INSTALL_LEASE_READBACK_UNVERIFIED/);
 assert.equal(state.held,true);
 assert.equal(calls.includes('installRelease'),false);
 assert.equal(calls.includes('reservationRelease:false'),false);
});
test('uncertain status after lock attempt is never treated as idle',()=>{
 const {lease,calls}=fixture({unknown:true});
 assert.throws(()=>lease.acquire());
 assert.equal(calls.includes('installRelease'),false);
 assert.equal(calls.includes('installAcquire'),false);
 assert.equal(calls.includes('reservationRelease:false'),true);
});
test('failed transaction preserves install lock with recovery marker and owner reservation',()=>{
 const {lease,calls,state}=fixture();
 lease.acquire();
 lease.release({retain:true});
 assert.equal(state.held,true);
 assert.equal(state.recoveryRequired,true);
 assert.equal(calls.includes('holdForRecovery'),true);
 assert.equal(calls.includes('installRelease'),false);
 assert.equal(calls.includes('reservationRelease:true'),true);
});
test('loss of owner proof blocks release and preserves lock',()=>{
 const {calls,state}=fixture();
 const reservation={
  acquire(){calls.push('reserve');},assertOwned(){calls.push('reservationCAS');return false;},
  release(){calls.push('reservationRelease');}
 };
 const lease=create7735SharedOwnerLease({
  reservation,
  readInstall:()=>({...state}),
  acquireInstall:()=>({owner,release(){calls.push('installRelease');},
   holdForRecovery(){calls.push('holdForRecovery');}})
 });
 assert.throws(()=>lease.acquire(),/ARCHIVE_RECOVERY_OWNER_CAS_UNVERIFIED/);
 assert.equal(calls.includes('installRelease'),false);
});

test('shared owner lease exposes a read-only proof of both held leases',()=>{
 const {lease,state}=fixture();
 assert.equal(lease.isHeld(),false);
 lease.acquire();
 assert.equal(lease.isHeld(),true);
 assert.equal(state.held,true);
 lease.release({retain:false});
 assert.equal(lease.isHeld(),false);
 assert.equal(state.held,false);
});
