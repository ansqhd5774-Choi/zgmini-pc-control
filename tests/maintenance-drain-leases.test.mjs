import test from 'node:test';import assert from 'node:assert/strict';
import {blockingControllerLeaseEntries} from '../tools/update.mjs';
const row=(name,{directory=true,alias=false}={})=>({name,isDirectory:()=>directory,isSymbolicLink:()=>alias});
const archive='supervisor.dead-1aea650a-6c62-4af0-9034-02f0e120d0db';
test('verified archive naming/type does not block idle drain; active and unknown leases still block',()=>{
 const entries=[row('supervisor'),row(archive),row('seat-1'),row('request-other'),row('supervisor.dead-unverified')];
 assert.deepEqual(blockingControllerLeaseEntries(entries).map(x=>x.name),['seat-1','request-other','supervisor.dead-unverified']);
});
test('archive alias and non-directory cannot hide a live or unverified lease',()=>{
 const entries=[row(archive,{alias:true}),row(archive,{directory:false})];assert.equal(blockingControllerLeaseEntries(entries).length,2);assert.throws(()=>blockingControllerLeaseEntries(null),/INVENTORY_UNVERIFIED/);
});
