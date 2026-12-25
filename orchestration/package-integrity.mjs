import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import path from 'node:path';
const need=(ok,code)=>{if(!ok)throw Error(code);};
const safe=p=>typeof p==='string'&&/^[A-Za-z0-9_./@-]+$/.test(p)&&p.split('/').every(s=>s&&s!=='.'&&s!=='..');
export function createLockedPackageReader({packageJson,lockfile,readArchive}){
 const root=JSON.parse(packageJson),lock=JSON.parse(lockfile),cache=new Map();
 need([2,3].includes(lock.lockfileVersion)&&lock.packages&&typeof readArchive==='function','PACKAGE_LOCK_INVALID');
 function load(name){
  if(cache.has(name))return cache.get(name);
  need(safe(name)&&Object.hasOwn({...root.dependencies,...root.devDependencies,...root.optionalDependencies},name),'PACKAGE_UNREGISTERED');
  const pin=lock.packages['node_modules/'+name];
  need(pin&&typeof pin.version==='string'&&/^sha512-[A-Za-z0-9+/]{86}==$/.test(pin.integrity??'')&&!pin.link,'PACKAGE_LOCK_INVALID');
  const archive=readArchive(name,pin.version);
  need(Buffer.isBuffer(archive)&&archive.length<=32*1024*1024,'PACKAGE_ARCHIVE_MISSING');
  need('sha512-'+createHash('sha512').update(archive).digest('base64')===pin.integrity,'PACKAGE_INTEGRITY_MISMATCH');
  const tar=gunzipSync(archive,{maxOutputLength:64*1024*1024}),files=new Map();
  let offset=0;
  while(offset+512<=tar.length){
   const h=tar.subarray(offset,offset+512);
   if(h.every(b=>b===0))break;
   const field=(a,b)=>h.subarray(a,b).toString('utf8').split('\0')[0];
   const filename=field(0,100),sizeText=field(124,136).trim();
   need(/^[0-7]+$/.test(sizeText)&&!field(345,500),'PACKAGE_ARCHIVE_UNSUPPORTED');
   const size=parseInt(sizeText,8),type=h[156];
   need((type===0||type===48)&&filename.startsWith('package/')&&safe(filename.slice(8))&&!files.has(filename.slice(8))&&offset+512+size<=tar.length,'PACKAGE_ARCHIVE_UNSUPPORTED');
   files.set(filename.slice(8),tar.subarray(offset+512,offset+512+size));
   offset+=512+Math.ceil(size/512)*512;
  }
  need(offset+1024<=tar.length&&tar.subarray(offset).every(b=>b===0),'PACKAGE_ARCHIVE_INVALID');
  const meta=JSON.parse(files.get('package.json')??'null');
  need(meta?.name===name&&meta.version===pin.version,'PACKAGE_VERSION_MISMATCH');
  const result={meta,files};cache.set(name,result);return result;
 }
 function resolve(spec){
  const parts=spec.split('/'),name=parts.slice(0,spec.startsWith('@')?2:1).join('/'),sub=parts.slice(spec.startsWith('@')?2:1).join('/');
  const {meta,files}=load(name);
  let entry;
  if(Object.hasOwn(meta,'exports')){
   let e=meta.exports;
   if(e&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).some(k=>k.startsWith('.')))e=e[sub?'./'+sub:'.'];
   else need(!sub,'PACKAGE_EXPORT_UNAVAILABLE');
   while(e&&typeof e==='object'&&!Array.isArray(e)){
    const key=Object.keys(e).find(k=>['node','import','default'].includes(k));e=key?e[key]:null;
   }
   need(typeof e==='string'&&e.startsWith('./'),'PACKAGE_EXPORT_UNAVAILABLE');entry=e.slice(2);
  }else entry=sub||meta.main||'index.js';
  if(entry.startsWith('./'))entry=entry.slice(2);
  need(safe(entry)&&files.has(entry),'PACKAGE_ENTRY_MISSING');
  need(entry.endsWith('.mjs')||(entry.endsWith('.js')&&meta.type==='module'),'PACKAGE_TYPE_UNSUPPORTED');
  return 'node_modules/'+name+'/'+entry;
 }
 function read(file){
  const parts=file.slice('node_modules/'.length).split('/'),n=parts[0].startsWith('@')?2:1;
  const {meta,files}=load(parts.slice(0,n).join('/')),entry=parts.slice(n).join('/');
  need(safe(entry)&&!entry.split('/').slice(0,-1).some((_,i,a)=>files.has(a.slice(0,i+1).join('/')+'/package.json')),'PACKAGE_NESTED_SCOPE_UNSUPPORTED');
  need(entry.endsWith('.mjs')||(entry.endsWith('.js')&&meta.type==='module'),'PACKAGE_TYPE_UNSUPPORTED');
  return files.get(entry)??null;
 }
 return Object.freeze({resolve,read});
}
