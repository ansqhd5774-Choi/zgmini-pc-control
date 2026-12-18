import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {allowedMask,permitsUntrustedMask,resolveProtectedStartupPath,verifyProtectedStartupIdentity} from '../shared-ops-startup-protection.mjs';
for(let bit=0;bit<32;bit++)test('ACL bit '+bit,()=>assert.equal(permitsUntrustedMask(2**bit),Boolean(allowedMask&(2**bit))));
const identity={watchdogSid:'S-1-5-21-1',captureSid:'S-1-5-21-1',identifySid:'S-1-5-21-1',profilePath:'C:\\Users\\Test',appData:'C:\\Users\\Test\\AppData\\Roaming'};
test('fixed path',()=>assert.equal(resolveProtectedStartupPath(identity),identity.appData+'\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ZGMINI_PC_MAINTENANCE.vbs'));
for(const patch of [{captureSid:'S-1-5-21-2'},{identifySid:'S-1-5-21-2'},{watchdogSid:''},{appData:'C:\\Other'},{appData:'C:\\Users\\Test\\..\\AppData\\Roaming'},{profilePath:'\\\\server\\share'}])test('reject '+JSON.stringify(patch),()=>assert.throws(()=>resolveProtectedStartupPath({...identity,...patch})));
const bytes=Buffer.from('fixture'),expectedSha256=createHash('sha256').update(bytes).digest('hex');
const ports={readIdentity:async()=>identity,readAcl:async()=>'a'.repeat(64),readStableBytes:async()=>bytes,expectedSha256};
test('stable authority evidence',async()=>assert.equal((await verifyProtectedStartupIdentity(ports)).status,'VERIFIED'));
for(const patch of [{readAcl:async()=>null},{readStableBytes:async()=>Buffer.from('wrong')},{readIdentity:async()=>{throw Error('missing')}},{expectedSha256:'bad'}])test('fail closed '+Object.keys(patch)[0],async()=>assert.deepEqual(await verifyProtectedStartupIdentity({...ports,...patch}),{status:'UNKNOWN'}));
test('ACL drift',async()=>{let n=0;assert.deepEqual(await verifyProtectedStartupIdentity({...ports,readAcl:async()=>String(++n).repeat(64)}),{status:'UNKNOWN'});});

// Independent expected constants, not the implementation's exported mask.
test('exact mask contract',()=>assert.equal(allowedMask,0x201200a9));
for(const mask of [NaN,Infinity,-2147483649,4294967296,1.5,'1',null])test('invalid mask '+String(mask),()=>assert.equal(permitsUntrustedMask(mask),false));
for(const mask of [-2147483648,0x80000000,0x02000000,0x01000000,0x201200ab])test('blocked mask '+mask,()=>assert.equal(permitsUntrustedMask(mask),false));
test('combined allowed mask',()=>assert.equal(permitsUntrustedMask(0x201200a9),true));
for(const name of ['CON','NUL.txt','COM1','LPT²','Test.','Test '])test('invalid profile component '+name,()=>{const profilePath='C:\\Users\\'+name;assert.throws(()=>resolveProtectedStartupPath({...identity,profilePath,appData:profilePath+'\\AppData\\Roaming'}));});
test('non-string SID',()=>{const x=['S-1-5-21-1'];assert.throws(()=>resolveProtectedStartupPath({...identity,watchdogSid:x,captureSid:x,identifySid:x}));});
for(const patch of [{expectedSha256:[expectedSha256]},{readAcl:async()=>['a'.repeat(64)]},{readStableBytes:async()=>new Uint8Array(bytes)},{now:()=>null},{now:()=> 'invalid'},{now:()=> '2026-12-19'}])test('invalid evidence '+Object.keys(patch)[0]+' '+String(patch.now?.()),async()=>assert.deepEqual(await verifyProtectedStartupIdentity({...ports,...patch}),{status:'UNKNOWN'}));
test('identity drift',async()=>{let n=0;assert.deepEqual(await verifyProtectedStartupIdentity({...ports,readIdentity:async()=>{const profilePath='C:\\Users\\Test'+(++n);return {...identity,profilePath,appData:profilePath+'\\AppData\\Roaming'};}}),{status:'UNKNOWN'});});
