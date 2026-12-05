// Resolve installed runtime packages without executing package code or npm.
import fs from 'node:fs';
import path from 'node:path';
import {builtinModules} from 'node:module';
const need=(x,c)=>{if(!x)throw Object.assign(Error(c),{code:c});};
const builtin=new Set(builtinModules.map(x=>x.replace(/^node:/,'')));
const ignored=new Set(['.bin','.cache','.mf','.vite','.vite-temp','.wrangler']);
export function nativeCoreDependencyFiles(root,afterFiles=new Map()){
 const roots=new Set(['wrangler']),seen=new Set(),files=new Set(),origin=fs.realpathSync.native(path.join(root,'node_modules'));
 const references=bytes=>{for(const m of bytes.toString('utf8').matchAll(/\b(?:from\s+|import\s+|import\s*\(\s*|require\s*\(\s*)['"]([@a-zA-Z0-9][a-zA-Z0-9@._/:-]*)['"]/g)){const s=m[1];if(s.includes(':')||builtin.has(s))continue;roots.add(s.startsWith('@')?s.split('/').slice(0,2).join('/'):s.split('/')[0]);}};
 const scan=rel=>{if(!fs.existsSync(path.join(root,rel)))return;for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){const p=rel+'/'+e.name;if(e.isDirectory()&&!e.name.startsWith('.')&&!['__tests__','node_modules'].includes(e.name))scan(p);else if(e.isFile()&&/\.(?:mjs|js|ts)$/.test(e.name)&&!/(?:\.test\.|\.fixture\.)/.test(e.name))references(afterFiles.get(p)??fs.readFileSync(path.join(root,p)));}};
 scan('scripts/pc-writer');scan('lib');for(const bytes of afterFiles.values())references(bytes);
 const resolve=(name,from)=>{need(/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name),'WRITER_NATIVE_PACKAGE_NAME_STOP');let dir=from;for(let i=0;i<32;i++){const p=path.join(dir,'node_modules',name);if(fs.existsSync(path.join(p,'package.json')))return p;const up=path.dirname(dir);if(up===dir)break;dir=up;}return null;};
 const queue=[...roots].sort().map(name=>({name,from:root,required:true}));
 const walk=(pkg,rel='')=>{for(const e of fs.readdirSync(path.join(pkg,rel),{withFileTypes:true})){if(ignored.has(e.name)||e.name==='node_modules')continue;need(!e.isSymbolicLink(),'WRITER_NATIVE_PACKAGE_LINK_STOP');const p=path.join(pkg,rel,e.name);if(e.isDirectory())walk(pkg,path.join(rel,e.name));else if(e.isFile()){files.add(path.relative(root,p).replaceAll('\\','/'));need(files.size<=100000,'WRITER_NATIVE_INVENTORY_LIMIT_STOP');}}};
 while(queue.length){const {name,from,required}=queue.shift(),pkg=resolve(name,from);if(!pkg){need(!required,'WRITER_NATIVE_REQUIRED_PACKAGE_MISSING');continue;}const canonical=fs.realpathSync.native(pkg);need(canonical.toLowerCase().startsWith(origin.toLowerCase()+path.sep),'WRITER_NATIVE_PACKAGE_ORIGIN_STOP');if(seen.has(canonical.toLowerCase()))continue;seen.add(canonical.toLowerCase());const m=JSON.parse(fs.readFileSync(path.join(pkg,'package.json')));if(Array.isArray(m.os)&&((m.os.includes('!'+process.platform))||m.os.some(x=>!x.startsWith('!'))&&!m.os.includes(process.platform))) {need(!required,'WRITER_NATIVE_PACKAGE_PLATFORM_STOP');continue;}walk(pkg);for(const dep of Object.keys(m.dependencies??{}))queue.push({name:dep,from:pkg,required:!Object.hasOwn(m.optionalDependencies??{},dep)});for(const dep of new Set([...Object.keys(m.optionalDependencies??{}),...Object.keys(m.peerDependencies??{}),...(Array.isArray(m.bundleDependencies)?m.bundleDependencies:[])]))queue.push({name:dep,from:pkg,required:false});}
 return {files:[...files].sort(),roots:[...roots].sort(),packageCount:seen.size,dependencyRoot:origin};
}
