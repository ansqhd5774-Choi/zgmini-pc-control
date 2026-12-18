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
