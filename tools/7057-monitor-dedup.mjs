// Read-only decision against a caller-verified durable inventory.
export function monitorDedup(verified,inventory){
 if(verified?.verified!==true||typeof verified.dedupKey!=='string'||! /^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(verified.dedupKey))return 'INCOMPLETE';
 if(inventory?.complete!==true||inventory?.durableVerified!==true||!Array.isArray(inventory.keys)||inventory.keys.some(k=>typeof k!=='string')||new Set(inventory.keys).size!==inventory.keys.length)return 'INCOMPLETE';
 const prefix=verified.dedupKey.slice(0,verified.dedupKey.lastIndexOf('/')+1);
 const same=inventory.keys.filter(k=>k.startsWith(prefix));
 if(same.some(k=>k!==verified.dedupKey))return 'CONFLICT';
 return same.length?'ALREADY_RECORDED':'NEW_CANDIDATE';
}
