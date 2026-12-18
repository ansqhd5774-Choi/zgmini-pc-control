import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyWindowsStartup} from '../shared-ops-startup-windows.mjs';
test('native verification fails closed without authority',async()=>assert.deepEqual(await verifyWindowsStartup({platform:'win32',env:{},readReceiverIdentity:()=>{throw Error('unexpected');}}),{status:'UNKNOWN'}));
test('native verification rejects CI',async()=>assert.deepEqual(await verifyWindowsStartup({platform:'win32',env:{GITHUB_ACTIONS:'true'},readReceiverIdentity:()=>{throw Error('unexpected');}}),{status:'UNKNOWN'}));

import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {nativeRelativePath} from '../shared-ops-native-source.mjs';
const source=fs.readFileSync(new URL('../shared-ops-startup-native.ps1',import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
const payload=Buffer.from('fixture');
const sid='S-1-5-21-1';
const profilePath='C:\\Users\\Test';
const appData=profilePath+'\\AppData\\Roaming';
const file=path.win32.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs');
const paths=[file];while(paths[0]!==path.win32.parse(file).root)paths.unshift(path.win32.dirname(paths[0]));
function fixture({mutate=()=>{},receiverMutate=()=>{},sourceRead=()=>source,manifestRead=()=>({files:{[nativeRelativePath]:hash(source)}}),nativeError=null}={}){
 let native=0,identity=0,legacy=0;
 const options={platform:'win32',env:{},expectedSha256:hash(payload),
 readAuthenticatedManifest:manifestRead,readProtectedSource:sourceRead,
 readReceiverIdentity:()=>{const r={pid:123,bootAt:123,nonce:'12345678-1234-1234-1234-123456789abc',creationDate:'20261219010101.123456+540',sessionId:'1',sourceSha:'a'.repeat(40),startupSha256:hash(payload),captureSid:sid,identifySid:sid};receiverMutate(r,++identity);return r;},
 io:new Proxy({}, {get(){legacy++;throw Error('LEGACY_IO');}}),
 run:(exe,argv,opts)=>{
 if(argv.at(-1)==='-'){
 native++;if(nativeError)throw nativeError;
 const result={bytes:payload.toString('base64'),rows:paths.map((p,i)=>({path:p,filesystem:'NTFS',volumeSerial64:'1'.repeat(16),fileId128:(i+1).toString(16).toUpperCase().padStart(32,'0'),attributes:i===paths.length-1?32:16,links:1,size:i===paths.length-1?payload.length:0,sddl:'O:SYD:',descriptor:Buffer.alloc(20,1).toString('base64')}))};
 mutate(result,native);return JSON.stringify(result);
 }
 if(argv.at(-1).includes('ProfileList'))return JSON.stringify({watchdogSid:sid,profilePath,appData});
 legacy++;throw Error('LEGACY_COMMAND');
 }};
 return {options,counts:()=>({native,identity,legacy})};
}
test('native stable observation succeeds twice without fallback',async()=>{const f=fixture();const r=await verifyWindowsStartup(f.options);assert.equal(r.status,'VERIFIED');assert.match(r.evidenceSha256,/^[a-f0-9]{64}$/);assert.equal(new Date(r.observedAt).toISOString(),r.observedAt);assert.deepEqual(f.counts(),{native:2,identity:4,legacy:0});});
const failures=[
 ['source mutation',{sourceRead:()=>Buffer.from('bad')},0],
 ['manifest mutation',{manifestRead:()=>({files:{[nativeRelativePath]:'0'.repeat(64)}})},0],
 ['receiver drift',{receiverMutate:(r,n)=>{if(n===2)r.pid++;}},1],
 ['file ID drift',{mutate:(r,n)=>{if(n===2)r.rows.at(-1).fileId128='F'.repeat(32);}},2],
 ['ACL drift',{mutate:(r,n)=>{if(n===2)r.rows.at(-1).descriptor=Buffer.alloc(20,2).toString('base64');}},2],
 ['file bytes mismatch',{mutate:r=>{r.bytes=Buffer.from('bad').toString('base64');}},1],
 ['volume mismatch',{mutate:r=>{r.rows.at(-1).volumeSerial64='2'.repeat(16);}},1],
 ['path mismatch',{mutate:r=>{r.rows.at(-1).path='C:\\other';}},1],
 ['reparse point',{mutate:r=>{r.rows.at(-1).attributes|=1024;}},1],
 ['hard link',{mutate:r=>{r.rows.at(-1).links=2;}},1],
 ['invalid descriptor',{mutate:r=>{r.rows.at(-1).descriptor='bad';}},1],
 ['missing row',{mutate:r=>{r.rows.pop();}},1],
 ['native error',{nativeError:Error('native failure')},1],
 ['native timeout',{nativeError:Object.assign(Error('timeout'),{code:'ETIMEDOUT'})},1]
];
for(const [name,overrides,calls] of failures)test('native fail closed: '+name,async()=>{const f=fixture(overrides);assert.deepEqual(await verifyWindowsStartup(f.options),{status:'UNKNOWN'});assert.equal(f.counts().native,calls);assert.equal(f.counts().legacy,0);});
