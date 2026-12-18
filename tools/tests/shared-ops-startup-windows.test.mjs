import test from 'node:test';
import assert from 'node:assert/strict';
import {createWindowsStartupPorts,verifyWindowsStartup} from '../shared-ops-startup-windows.mjs';
const sid='S-1-5-21-1',identity={watchdogSid:sid,profilePath:'C:\\Users\\Test',appData:'C:\\Users\\Test\\AppData\\Roaming'};
const opts={platform:'win32',env:{},readReceiverIdentity:async()=>({captureSid:sid,identifySid:sid}),run:()=>JSON.stringify(identity)};
test('non Windows denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,platform:'linux'})));
test('CI denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,env:{GITHUB_ACTIONS:'true'}})));
test('missing authority denied',()=>assert.throws(()=>createWindowsStartupPorts({...opts,readReceiverIdentity:null})));
test('identity joins host and receiver',async()=>assert.deepEqual(await createWindowsStartupPorts(opts).readIdentity(),{...identity,captureSid:sid,identifySid:sid}));
test('foreign ACL path denied',async()=>assert.rejects(createWindowsStartupPorts(opts).readAcl('C:\\other',sid)));
test('foreign file path denied',async()=>assert.rejects(createWindowsStartupPorts(opts).readStableBytes('C:\\other')));
test('failed host query unknown',async()=>assert.deepEqual(await verifyWindowsStartup({...opts,expectedSha256:'a'.repeat(64),run:()=>{throw Error('failed')}}),{status:'UNKNOWN'}));

test('host output shape rejected',async()=>assert.rejects(createWindowsStartupPorts({...opts,run:()=>JSON.stringify({...identity,extra:true})}).readIdentity()));
test('PowerShell UTF8 output explicit',async()=>{let args;await createWindowsStartupPorts({...opts,run:(_p,a)=>{args=a;return JSON.stringify(identity)}}).readIdentity();assert.match(args.at(-1),/Console\]::OutputEncoding/);});
