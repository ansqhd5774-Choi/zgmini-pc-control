// Existing fixed R17 VBS evidence predicates. No PC I/O or runtime execution.
import path from 'node:path';

export const R17_VBS_CHAIN=Object.freeze([
 {path:'data/pc-writer/archive-sidecar-r7/run-original-then-archive.vbs',
  sha256:'9d5bc3429cd74813207cfc393eb04eff11a78106096964b80bf7833440385b7c'},
 {path:'data/pc-writer/cutover-evidence/inflation-r37-2026-10-20T19-39-19-549Z/run-local-core.vbs',
  sha256:'bb3e11c0b5c8da07162b1c824e7b52e7a7c2f987c079f29713211a2413932b01'},
]);
export function decodeR17Launcher(bytes){
 if(bytes.length>=2&&bytes[0]===0xff&&bytes[1]===0xfe)
  return bytes.subarray(2).toString('utf16le');
 if(bytes.length>=2&&bytes[0]===0xfe&&bytes[1]===0xff){
  const body=Buffer.from(bytes.subarray(2));
  if(body.length%2!==0)return '';
  return body.swap16().toString('utf16le');
 }
 if(bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf)
  return bytes.subarray(3).toString('utf8');
 if(bytes.length>3&&bytes[1]===0&&bytes[3]===0)return bytes.toString('utf16le');
 return bytes.toString('utf8');
}

export function assessR17TaskChain({action,launchers}={}){
 const first=R17_VBS_CHAIN[0],second=R17_VBS_CHAIN[1];
 if(!action||!Array.isArray(launchers)||launchers.length!==2)return false;
 if(!/[/\\]wscript\.exe$/i.test(action.command??''))return false;
 const arg=(action.arguments??'').trim().replace(/^"|"$/g,'');
 const normalized=path.win32.normalize(arg).toLowerCase();
 if(!normalized.endsWith(path.win32.normalize(first.path.replaceAll('/', '\\')).toLowerCase()))return false;
 if(launchers[0]?.sha256!==first.sha256||launchers[1]?.sha256!==second.sha256)return false;
 // Static chain only, never proof of which executable version is running.
 const firstText=launchers[0]?.text??'',secondText=launchers[1]?.text??'';
 return /run-local-core\.vbs/i.test(firstText)&&/local-cycle\.mjs/i.test(secondText);
}

// Fixed, non-sensitive predicates only; never return Task XML or VBS text.
export function diagnoseR17TaskChain({action,launchers}={}){
 const first=R17_VBS_CHAIN[0],second=R17_VBS_CHAIN[1];
 const arg=(action?.arguments??'').trim().replace(/^"|"$/g,'');
 const normalized=path.win32.normalize(arg).toLowerCase();
 return {
  commandWscript:/[/\\]wscript\.exe$/i.test(action?.command??''),
  expectedLauncherArgument:normalized.endsWith(path.win32.normalize(first.path.replaceAll('/', '\\')).toLowerCase()),
  firstLauncherHash:launchers?.[0]?.sha256===first.sha256,
  secondLauncherHash:launchers?.[1]?.sha256===second.sha256,
  firstHop: /run-local-core\.vbs/i.test(launchers?.[0]?.text??''),
  secondHop:/local-cycle\.mjs/i.test(launchers?.[1]?.text??''),
 };
}

