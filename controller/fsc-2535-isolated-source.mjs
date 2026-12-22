import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {FSC_PROBE_SOURCE} from './fsc-2535-probe-contract.mjs';
const branch='feat/2535-kr-fear-greed-commercial-data-20261222';
const entry='scripts/pc-writer/collect-local.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
function regular(root,rel){
 let p=root;
 for(const part of rel.split('/')){
  p=path.join(p,part);
  need(!fs.lstatSync(p).isSymbolicLink(),'FSC_SOURCE_LINK');
 }
 const real=fs.realpathSync(p);
 need(real.startsWith(root+path.sep)&&fs.statSync(real).isFile(),'FSC_SOURCE_ESCAPE');
 return fs.readFileSync(real);
}
export function copyApprovedFscSource({host,workspace,sourceSha}){
 const a=host?.approvedSources?.[sourceSha];
 need(sourceSha===FSC_PROBE_SOURCE&&a?.branch===branch&&a?.entrypoint===entry,'FSC_SOURCE_NOT_APPROVED');
 need(path.isAbsolute(a.root??'')&&/^[a-f0-9]{64}$/.test(a.manifestSha256??''),'FSC_APPROVAL_INVALID');
 const root=fs.realpathSync(a.root);
 const bytes=regular(root,'manifest.json');
 need(sha(bytes)===a.manifestSha256,'FSC_MANIFEST_DRIFT');
 const m=JSON.parse(bytes.toString('utf8'));
 need(m.sourceSha===sourceSha&&m.sourceBranch===branch&&m.entrypoint===entry,'FSC_MANIFEST_IDENTITY');
 need(m.files&&typeof m.files==='object'&&!Array.isArray(m.files),'FSC_MANIFEST_INVALID');
 const entries=Object.entries(m.files);
 need(entries.length>0&&entries.length<=3000&&Object.hasOwn(m.files,entry)&&Object.hasOwn(m.files,'scripts/pc-writer/fsc-2535-probe-local.mjs')&&Object.hasOwn(m.files,'scripts/pc-writer/fsc-2535-probe.mjs'),'FSC_MANIFEST_INVALID');
 need(!fs.lstatSync(path.join(root,'source')).isSymbolicLink(),'FSC_SOURCE_LINK');
 const src=fs.realpathSync(path.join(root,'source'));
 need(src.startsWith(root+path.sep),'FSC_SOURCE_ESCAPE');
 const verified=[];let size=0;
 for(const [rel,expected] of entries){
  need(rel.length<=240&&(/^(scripts\/pc-writer|worker|lib|config|vendor)\/[A-Za-z0-9_.\/-]+$/.test(rel)||rel==='package.json')&&rel.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.endsWith('.')&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x))&&/^[a-f0-9]{64}$/.test(expected),'FSC_FILE_PATH_INVALID');
  const data=regular(src,rel);size+=data.length;
  need(size<=64*1024*1024,'FSC_SOURCE_SIZE_LIMIT');
  need(sha(data)===expected,'FSC_SOURCE_FILE_DRIFT');
  verified.push([rel,data]);
 }
 const dest=path.join(fs.realpathSync(workspace),'fsc-source');
 fs.mkdirSync(dest);
 for(const [rel,data] of verified){
  const target=path.join(dest,...rel.split('/'));
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,data,{flag:'wx'});
 }
 return {sourceRoot:dest,entrypoint:path.join(dest,...entry.split('/')),sourceSha,verifiedFileCount:verified.length};
}
