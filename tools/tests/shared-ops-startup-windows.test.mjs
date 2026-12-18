import test from 'node:test';
import assert from 'node:assert/strict';
import {createWindowsStartupPorts,verifyWindowsStartup} from '../shared-ops-startup-windows.mjs';
const sid='S-1-5-21-1',identity={watchdogSid:sid,profilePath:'C:\\Users\\Test',appData:'C:\\Users\\Test\\AppData\\Roaming'};
const receiver={captureSid:sid,identifySid:sid,pid:123,nonce:'12345678-1234-1234-1234-123456789abc',bootAt:123,creationDate:'20261219010101.123456+540',sessionId:'1',sourceSha:'a'.repeat(40),startupSha256:'b'.repeat(64)};
const opts={platform:'win32',env:{},readReceiverIdentity:async()=>receiver,run:()=>JSON.stringify(identity)};
test('non Windows denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,platform:'linux'})));
test('CI denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,env:{GITHUB_ACTIONS:'true'}})));
test('missing authority denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,readReceiverIdentity:null})));
test('identity joins host and receiver',async()=>assert.equal((await createWindowsStartupPorts(opts).readIdentity()).startupSha256,receiver.startupSha256));
test('foreign ACL path denied',async()=>assert.rejects(createWindowsStartupPorts(opts).readAcl('C:\\other',sid)));
test('foreign file path denied',async()=>assert.rejects(createWindowsStartupPorts(opts).readStableBytes('C:\\other')));
test('failed host query unknown',async()=>assert.deepEqual(await verifyWindowsStartup({...opts,expectedSha256:'a'.repeat(64),run:()=>{throw Error('failed')}}),{status:'UNKNOWN'}));

test('host output shape rejected',async()=>assert.rejects(createWindowsStartupPorts({...opts,run:()=>JSON.stringify({...identity,extra:true})}).readIdentity()));
test('PowerShell UTF8 output explicit',async()=>{let args;await createWindowsStartupPorts({...opts,run:(_p,a)=>{args=a;return JSON.stringify(identity)}}).readIdentity();assert.match(args.at(-1),/Console\]::OutputEncoding/);});

for(const patch of [{pid:0},{nonce:'bad'},{bootAt:0},{creationDate:'bad'},{sessionId:1},{sourceSha:'bad'},{startupSha256:'bad'}])test('receiver field rejected '+Object.keys(patch)[0],async()=>assert.rejects(createWindowsStartupPorts({...opts,readReceiverIdentity:async()=>({...receiver,...patch})}).readIdentity()));
test('receiver restart changes binding',async()=>{let pid=123;const p=createWindowsStartupPorts({...opts,readReceiverIdentity:async()=>({...receiver,pid:pid++})});assert.notEqual((await p.readIdentity()).receiverBinding,(await p.readIdentity()).receiverBinding);});
