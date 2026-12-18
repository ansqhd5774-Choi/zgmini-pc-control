import {createHash} from 'node:crypto';
export const PACKAGE_SHA256='002cfe4f4b63e322e9c8170cea4d7d97e3e2d18246887325f969bb75f482f4dc';
export const ENTRY_COUNT=2303;
const sha=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
export function validateRuntimeRelativePath(p){
 need(typeof p==='string'&&p.length>0&&p.length<=240,'RUNTIME_PATH');
 for(const s of p.split('/')){
  need(/^[A-Za-z0-9_.+@ -]+$/.test(s)&&s!=='.'&&s!=='..'&&!/[. ]$/.test(s)&&!/^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(?:\.|$)/i.test(s),'RUNTIME_PATH');
 }
 return p;
}
// Pure preparation contract. The trusted extractor must independently bind entries
// to the verified package bytes. This function does not grant installation authority.
export function planRuntimeInventory(entries){
 need(Array.isArray(entries)&&entries.length===ENTRY_COUNT,'RUNTIME_COUNT');
 const seen=new Set(),files=[];
 for(const entry of entries){
  const p=validateRuntimeRelativePath(entry?.path);
  const key=p.toLowerCase();
  need(!seen.has(key),'RUNTIME_DUPLICATE');
  need(entry.kind==='file'&&Buffer.isBuffer(entry.bytes),'RUNTIME_ENTRY');
  need(!/(^|\/)__pycache__(\/|$)|\.pyc$/i.test(p),'RUNTIME_CACHE');
  seen.add(key);
  files.push({path:p,size:entry.bytes.length,sha256:sha(entry.bytes)});
 }
 for(const p of seen){
  const parts=p.split('/');
  for(let i=1;i<parts.length;i++)need(!seen.has(parts.slice(0,i).join('/')),'RUNTIME_PATH_COLLISION');
 }
 need(seen.has('python.exe')&&seen.has('python315.dll')&&seen.has('lib/encodings/__init__.py'),'RUNTIME_REQUIRED');
 files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const manifestBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_GMAIL_RUNTIME_INVENTORY_V1',files})+'\n');
 return {manifestBytes,manifestSha256:sha(manifestBytes),packageBindingVerified:false,installationAuthorized:false,runtimeExecuted:false};
}
export function verifyRuntimePackage(bytes){
 need(Buffer.isBuffer(bytes)&&sha(bytes)===PACKAGE_SHA256,'RUNTIME_PACKAGE_DIGEST');
 return true;
}
