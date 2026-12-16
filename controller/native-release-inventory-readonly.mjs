// #7370: pure projection of an already verified native release manifest.
// No filesystem, network, or operational side effects. Not an execution authorization.
import {createHash} from 'node:crypto';
const SHA=/^[a-f0-9]{40}$/;
const HASH=/^[a-f0-9]{64}$/;
const effects={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
const unknown=code=>({status:'STATE_UNKNOWN',code,...effects});
export function projectVerifiedReleaseInventory({manifest,descriptor,verifiedManifestSha256,completeManifestVerified}={}){
 if(completeManifestVerified!==true||!HASH.test(verifiedManifestSha256??'')||verifiedManifestSha256!==descriptor?.manifestSha256)return unknown('MANIFEST_VERIFICATION_REQUIRED');
 if(manifest?.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||!SHA.test(manifest.source??'')||manifest.source!==descriptor?.source||!manifest.requestId||manifest.requestId!==descriptor?.requestId||!HASH.test(manifest.closureSha256??'')||!Array.isArray(manifest.files)||manifest.files.length<1||manifest.files.length>100000)return unknown('MANIFEST_IDENTITY_INVALID');
 const seen=new Set(),files=[];
 for(const row of manifest.files){
  const p=row?.path;
  if(typeof p!=='string'||p.length>1024||p.split('/').some(s=>!s||s==='.'||s==='..'||Array.from(s).some(ch=>ch.charCodeAt(0)<32||'\\:<>"|?*'.includes(ch))||/[. ]$/.test(s))||!HASH.test(row.sha256??'')||!Number.isSafeInteger(row.size)||row.size<0)return unknown('MANIFEST_ENTRY_INVALID');
  const key=p.toLowerCase();
  if(seen.has(key))return unknown('MANIFEST_PATH_COLLISION');
  seen.add(key);files.push({path:p,sha256:row.sha256,size:row.size});
 }
 files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const serialized=JSON.stringify(files);
 if(Buffer.byteLength(serialized)>16*1024*1024)return unknown('MANIFEST_INVENTORY_TOO_LARGE');
 return {status:'PASS',code:'VERIFIED_RELEASE_INVENTORY',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha:manifest.source,manifestSha256:verifiedManifestSha256,closureSha256:manifest.closureSha256,fileCount:files.length,inventorySha256:createHash('sha256').update(serialized).digest('hex'),files,...effects};
}
