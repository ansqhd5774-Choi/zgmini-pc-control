import path from 'node:path';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sid=/^S-1-[0-9]+(?:-[0-9]+)+$/;
export const allowedMask=0x201200a9;
export function permitsUntrustedMask(mask){
 return Number.isInteger(mask)&&mask>=-2147483648&&mask<=4294967295&&(mask&~allowedMask)===0;
}
export function resolveProtectedStartupPath({watchdogSid,captureSid,identifySid,appData,profilePath}){
 if(typeof watchdogSid!=='string'||watchdogSid.length>184||!sid.test(watchdogSid)||watchdogSid!==captureSid||watchdogSid!==identifySid)throw Error('SID_MISMATCH');
 const valid=p=>typeof p==='string'&&/^[A-Za-z]:\\[^<>:"|?*\x00-\x1f]+$/.test(p)&&p.split('\\').slice(1).every(s=>s&&s!=='.'&&s!=='..'&&!/[. ]$/.test(s)&&!/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(s));
 if(!valid(appData)||!valid(profilePath)||appData.toLowerCase()!==path.win32.join(profilePath,'AppData','Roaming').toLowerCase())throw Error('PROFILE_PATH');
 return path.win32.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs');
}
// Authority ports must be supplied by the protected Watchdog, not public input.
// This module does not establish the trustworthiness of those ports.
export async function verifyProtectedStartupIdentity({readIdentity,readAcl,readStableBytes,expectedSha256,now=()=>new Date().toISOString()}){
 try{
  if(typeof expectedSha256!=='string'||!/^[a-f0-9]{64}$/.test(expectedSha256))throw Error('PIN');
  const observe=async()=>{
   const identity=await readIdentity(),file=resolveProtectedStartupPath(identity);
   if(identity.startupSha256!==undefined&&identity.startupSha256!==expectedSha256)throw Error('RECEIVER_PIN');
   const acl=await readAcl(file,identity.watchdogSid);
   if(typeof acl!=='string'||!/^[a-f0-9]{64}$/.test(acl))throw Error('ACL');
   const bytes=await readStableBytes(file);
   if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>131072||hash(bytes)!==expectedSha256)throw Error('BYTES');
   return JSON.stringify([file,identity.watchdogSid,identity.captureSid,identity.identifySid,identity.receiverBinding??null,acl,hash(bytes)]);
  };
  const a=await observe(),b=await observe();
  if(a!==b)throw Error('DRIFT');
  const observedAt=now();
  if(typeof observedAt!=='string'||!Number.isFinite(Date.parse(observedAt))||new Date(observedAt).toISOString()!==observedAt)throw Error('CLOCK');
  return {status:'VERIFIED',evidenceSha256:hash(a),observedAt};
 }catch{return {status:'UNKNOWN'};}
}
