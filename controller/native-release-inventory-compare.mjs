import {createHash} from 'node:crypto';
const hash=/^[a-f0-9]{64}$/,sha=/^[a-f0-9]{40}$/;
const digest=x=>createHash('sha256').update(x).digest('hex');
export function compareReleaseInventory(local,remote){
 const unknown=code=>({status:'STATE_UNKNOWN',code});
 if(local?.status!=='PASS'||local.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||!sha.test(local.sourceSha??'')||!Array.isArray(local.files)||!local.files.length||local.fileCount!==local.files.length||digest(JSON.stringify(local.files))!==local.inventorySha256)return unknown('LOCAL_INVENTORY_UNVERIFIED');
 if(remote?.complete!==true||!sha.test(remote.sourceSha??'')||!Array.isArray(remote.files)||remote.fileCount!==remote.files.length||digest(JSON.stringify(remote.files))!==remote.inventorySha256)return unknown('REMOTE_INVENTORY_UNVERIFIED');
 const index=rows=>{const m=new Map();for(const f of rows){if(typeof f?.path!=='string'||!f.path||m.has(f.path)||!hash.test(f.sha256??'')||!Number.isSafeInteger(f.size)||f.size<0)return null;m.set(f.path,f);}return m;};
 const a=index(local.files),b=index(remote.files);if(!a||!b)return unknown('INVALID_INVENTORY');
 const counts={match:0,mismatch:0,missingOnGitHub:0,githubOnly:0},files=[];
 for(const [path,f] of a){const g=b.get(path);const state=!g?'missingOnGitHub':f.sha256===g.sha256&&f.size===g.size?'match':'mismatch';counts[state]++;files.push({path,state});}
 for(const path of b.keys())if(!a.has(path)){counts.githubOnly++;files.push({path,state:'githubOnly'});}
 return {status:'PASS',code:'INVENTORIES_COMPARED',scope:'LOCAL_RELEASE_CLOSURE',bytePolicy:'RAW_SHA256_NO_EOL_NORMALIZATION',localSourceSha:local.sourceSha,githubSourceSha:remote.sourceSha,denominator:a.size,matchPercent:100*counts.match/a.size,counts,files};
}
