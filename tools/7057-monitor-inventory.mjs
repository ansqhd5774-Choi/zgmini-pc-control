import {createHash} from 'node:crypto';
// A pinned, externally authenticated ledger snapshot. No writes or notification claims.
export function readMonitorInventory(bytes, expectedSha256) {
 const invalid={complete:false,durableVerified:false,keys:[]};
 if(!Buffer.isBuffer(bytes)||bytes.length>1048576||! /^[a-f0-9]{64}$/.test(expectedSha256??''))return invalid;
 if(createHash('sha256').update(bytes).digest('hex')!==expectedSha256)return invalid;
 let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return invalid;}
 if(data?.schema!=='ZGMINI_CLINE_MONITOR_INVENTORY_V1'||data.complete!==true||!Array.isArray(data.keys)||data.keys.some(k=>typeof k!=='string'||! /^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(k))||new Set(data.keys).size!==data.keys.length)return invalid;
 return {complete:true,durableVerified:true,keys:data.keys};
}

// Compare discovery with an independently authenticated, bounded request inventory.
// This does not authenticate the inventory producer or establish global coverage.
export function reconcileRequestScope(discovered,authoritative){
 const invalid={complete:false,ids:[]};
 if(authoritative?.complete!==true||authoritative?.authenticated!==true||!Array.isArray(authoritative.ids)||!Array.isArray(discovered))return invalid;
 const valid=ids=>ids.every(x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x))&&new Set(ids).size===ids.length;
 if(!valid(discovered)||!valid(authoritative.ids)||discovered.length!==authoritative.ids.length)return invalid;
 const set=new Set(authoritative.ids);
 if(discovered.some(x=>!set.has(x)))return invalid;
 return {complete:true,ids:[...discovered]};
}
