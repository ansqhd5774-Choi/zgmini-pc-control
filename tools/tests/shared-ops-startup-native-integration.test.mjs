import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyWindowsStartup} from '../shared-ops-startup-windows.mjs';
test('native verification fails closed without authority',async()=>assert.deepEqual(await verifyWindowsStartup({platform:'win32',env:{},readReceiverIdentity:()=>{throw Error('unexpected');}}),{status:'UNKNOWN'}));
test('native verification rejects CI',async()=>assert.deepEqual(await verifyWindowsStartup({platform:'win32',env:{GITHUB_ACTIONS:'true'},readReceiverIdentity:()=>{throw Error('unexpected');}}),{status:'UNKNOWN'}));
