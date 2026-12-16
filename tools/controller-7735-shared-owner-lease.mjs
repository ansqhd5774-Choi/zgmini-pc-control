// #7735 composable shared controller-install lease, required by the real
// post-acquisition transaction CAS. Source-only: no execution entrypoint.
// This is NOT a grant to archive; Owner admission, original CAS, approval
// provenance and protection remain mandatory at each separately trusted port.
import {create7735OwnerReservation} from './controller-7735-owner-reservation.mjs';
import {acquireMaintenanceLock,maintenanceLockStatus} from './maintenance-lock.mjs';

const ROOT='E:/ZGmini/automation/pc-maintenance';
const fail=code=>Object.assign(Error(code),{code});
const need=(v,code)=>{if(!v)throw fail(code);};
const valid=owner=>Number.isSafeInteger(owner?.pid)&&owner.pid>0&&
 typeof owner?.nonce==='string'&&/^[a-f0-9-]{36}$/i.test(owner.nonce);

// Both locks are independent: recovery reservation prevents competing Owner
// recoveries; controller-install prevents receiver installation while files
// are moved. Never remove a foreign or unverified claim/lease on failure.
export function create7735SharedOwnerLease({
 reservation=create7735OwnerReservation(),
 acquireInstall=(root,name,options)=>acquireMaintenanceLock(root,name,options),
 readInstall=(root,name)=>maintenanceLockStatus(root,name),
 root=ROOT
}={}){
 let acquired=false,install=null,installAttempted=false,retainRecovery=false;
 const status=()=>readInstall(root,'controller-install');
 const owned=()=>{
  need(acquired&&install&&valid(install.owner),
   'ARCHIVE_INSTALL_LEASE_NOT_ACQUIRED');
  need(reservation.assertOwned()===true,
   'ARCHIVE_RECOVERY_OWNER_CAS_UNVERIFIED');
  const s=status();
  need(s?.held===true&&s?.recoveryRequired===false&&
   s.ownerPid===install.owner.pid,
   'ARCHIVE_INSTALL_LEASE_READBACK_UNVERIFIED');
  // A PID is not a unique lease identity; the underlying lock release
  // method must independently CAS its owner nonce before removal.
  return true;
 };
 return Object.freeze({
  acquire(){
   need(!acquired&&!installAttempted,
    'ARCHIVE_INSTALL_LEASE_ALREADY_ATTEMPTED');
   // The Owner's independent approval, desktop proof and fixed live CAS
   // all run in reservation.acquire(), before any shared install lease write.
   reservation.acquire();
   acquired=true;
   try{
    const before=status();
    need(before?.held===false&&before?.recoveryRequired===false,
     'ARCHIVE_INSTALL_LEASE_NOT_IDLE');
    installAttempted=true;
    install=acquireInstall(root,'controller-install',
     {purpose:'controller-update'});
    need(valid(install?.owner)&&
     typeof install.release==='function'&&
     typeof install.holdForRecovery==='function',
     'ARCHIVE_INSTALL_LEASE_OWNER_UNVERIFIED');
    owned();
   }catch(e){
    // If the installer lock acquisition started, no cleanup is safe
    // without a provably idle readback. A foreign/new owner wins.
    let clean=false;
    try{
     const s=status();
     clean=s?.held===false&&s?.recoveryRequired===false;
    }catch{}
    retainRecovery=installAttempted&&!clean;
    if(!retainRecovery){
     // Retain nothing if the first write was only our own owner.json.
     reservation.release({retain:false});
     acquired=false;
    }
    throw e;
   }
  },
  isHeld(){try{return owned();}catch{return false;}},
  assertOwned:owned,
  // A journal/rename failure must NOT release the shared install lane:
  // its recovery marker preserves the uncertain owner scope for inspection.
  release({retain=true}={}){
   if(!acquired)return;
   if(install){
    owned();
    if(retain||retainRecovery){
     install.holdForRecovery();
     retainRecovery=true;
     reservation.release({retain:true});
     return;
    }
    // In a successful transaction the dedicated install lease is released
    // only by its existing nonce-attested release() implementation.
    install.release();
    install=null;
   }
   // An executed journal retains the recovery reservation by design.
   reservation.release({retain:retain||retainRecovery});
   acquired=false;
  }
 });
}
