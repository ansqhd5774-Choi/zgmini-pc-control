import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createStartupSourceAuthority} from '../runner-watchdog.mjs';
const path='tools/shared-ops-startup-native.ps1',raw=Buffer.from('source'),pin=createHash('sha256').update(raw).digest('hex');
function fixture(){let poisoned=false,checks=0,failAt=Infinity,bytes=Buffer.from(raw);const authority=createStartupSourceAuthority({check:()=>{if(poisoned||++checks>=failAt)throw Error('drift');},read:()=>bytes,pin,poison:()=>{poisoned=true;}});return {authority,fail:n=>{failAt=n;},change:b=>{bytes=b;},poisoned:()=>poisoned};}
test('fixed immutable manifest and copied bytes',()=>{const f=fixture(),m=f.authority.readAuthenticatedStartupManifest();assert.deepEqual(m.files,{[path]:pin});assert.ok(Object.isFrozen(m.files));const b=f.authority.readProtectedStartupSource(path);b.fill(0);assert.deepEqual(f.authority.readProtectedStartupSource(path),raw);});
for(const n of [1,2])test('generation drift at check '+n+' permanently denies',()=>{const f=fixture();f.fail(n);assert.throws(()=>f.authority.readProtectedStartupSource(path));assert.equal(f.poisoned(),true);f.fail(Infinity);assert.throws(()=>f.authority.readAuthenticatedStartupManifest());});
test('manifest postcheck drift denied',()=>{const f=fixture();f.fail(2);assert.throws(()=>f.authority.readAuthenticatedStartupManifest());assert.equal(f.poisoned(),true);});
test('wrong path poisons authority',()=>{const f=fixture();assert.throws(()=>f.authority.readProtectedStartupSource('other'));assert.equal(f.poisoned(),true);});
test('source drift poisons authority',()=>{const f=fixture();f.change(Buffer.from('changed'));assert.throws(()=>f.authority.readProtectedStartupSource(path));f.change(raw);assert.throws(()=>f.authority.readProtectedStartupSource(path));});
