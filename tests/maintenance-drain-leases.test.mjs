import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blockingControllerLeaseEntries} from '../tools/update.mjs';
const row=(name,{directory=true,alias=false}={})=>({name,isDirectory:()=>directory,isSymbolicLink:()=>alias});
const archive='supervisor.dead-1aea650a-6c62-4af0-9034-02f0e120d0db';
const timestampedArchive='supervisor.dead-1797401809390-16723013-ca34-4f91-bc79-9e823c43e1b3';
test('verified archive naming/type does not block idle drain; active and unknown leases still block',()=>{
 const entries=[row('supervisor'),row(archive),row(timestampedArchive),row('seat-1'),row('request-other'),row('supervisor.dead-unverified')];
 assert.deepEqual(blockingControllerLeaseEntries(entries).map(x=>x.name),['seat-1','request-other','supervisor.dead-unverified']);
});
test('archive alias and non-directory cannot hide a live or unverified lease',()=>{
 const entries=[row(archive,{alias:true}),row(archive,{directory:false}),row(timestampedArchive,{alias:true}),row(timestampedArchive,{directory:false})];
 assert.equal(blockingControllerLeaseEntries(entries).length,4);assert.throws(()=>blockingControllerLeaseEntries(null),/INVENTORY_UNVERIFIED/);
});
test('ports.restore drain check filters leases through blockingControllerLeaseEntries',()=>{
 const src=fs.readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
 assert.match(src,/restore:async[\s\S]*?blockingControllerLeaseEntries\(fs\.readdirSync\(path\.join\(controlRoot,'leases'\),\{withFileTypes:true\}\)\)/);
});
