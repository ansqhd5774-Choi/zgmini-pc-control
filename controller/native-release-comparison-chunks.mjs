import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
export function encodeComparisonChunks(result,{chunkBytes=4096,maxBytes=16*1024*1024}={}){
 if(result?.status!=='PASS'||!Array.isArray(result.files)||!Number.isSafeInteger(chunkBytes)||chunkBytes<256||chunkBytes>4096)return {status:'STATE_UNKNOWN',code:'INVALID_CHUNK_INPUT'};
 const raw=Buffer.from(JSON.stringify(result.files));
 if(raw.length>maxBytes)return {status:'STATE_UNKNOWN',code:'DETAIL_BUDGET_EXCEEDED'};
 const detailSha256=hash(raw),chunks=[];
 for(let i=0;i<raw.length;i+=chunkBytes){const b=raw.subarray(i,i+chunkBytes);chunks.push({index:chunks.length,sha256:hash(b),data:b.toString('base64')});}
 return {status:'PASS',detailSha256,byteCount:raw.length,chunkCount:chunks.length,chunks};
}
export function decodeComparisonChunks(bundle){
 if(bundle?.status!=='PASS'||!Array.isArray(bundle.chunks)||bundle.chunkCount!==bundle.chunks.length||bundle.chunks.length>65536)return null;
 let total=0;const parts=[];
 for(const [i,c] of bundle.chunks.entries()){if(c.index!==i||typeof c.data!=='string'||c.data.length>5464)return null;const b=Buffer.from(c.data,'base64');if(b.toString('base64')!==c.data||hash(b)!==c.sha256)return null;total+=b.length;if(total>16*1024*1024)return null;parts.push(b);}
 const raw=Buffer.concat(parts);if(raw.length!==bundle.byteCount||hash(raw)!==bundle.detailSha256)return null;
 try{const rows=JSON.parse(raw);return Array.isArray(rows)?rows:null;}catch{return null;}
}
