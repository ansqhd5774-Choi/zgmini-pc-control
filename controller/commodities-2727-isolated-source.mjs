import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {COMMODITIES_PROBE_SOURCE,COMMODITIES_PROBE_BRANCH,COMMODITIES_PROBE_ENTRY,COMMODITIES_PROBE_MANIFEST} from './commodities-2727-probe-contract.mjs';
const branch=COMMODITIES_PROBE_BRANCH;
const entry=COMMODITIES_PROBE_ENTRY;
const sha=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
function regular(root,rel){
 let p=root;
 for(const part of rel.split('/')){
  p=path.join(p,part);
  need(!fs.lstatSync(p).isSymbolicLink(),'COMMODITIES_SOURCE_LINK');
 }
 const real=fs.realpathSync(p);
 need(real.startsWith(root+path.sep)&&fs.statSync(real).isFile(),'COMMODITIES_SOURCE_ESCAPE');
 return fs.readFileSync(real);
}
export function copyApprovedCommoditiesSource({host,workspace,sourceSha}){
 const a=host?.approvedSources?.[sourceSha];
 need(sourceSha===COMMODITIES_PROBE_SOURCE&&a?.branch===branch&&a?.entrypoint===entry,'COMMODITIES_SOURCE_NOT_APPROVED');
 need(path.isAbsolute(a.root??'')&&a.manifestSha256===COMMODITIES_PROBE_MANIFEST,'COMMODITIES_APPROVAL_INVALID');
 const root=fs.realpathSync(a.root);
 const bytes=regular(root,'manifest.json');
 need(sha(bytes)===a.manifestSha256,'COMMODITIES_MANIFEST_DRIFT');
 const m=JSON.parse(bytes.toString('utf8'));
 need(m.schema==='ZGMINI_PC_SOURCE_BUNDLE_MANIFEST_V1'&&m.sourceRepository==='ansqhd5774-Choi/zgmini'&&m.sourceSha===sourceSha&&m.sourceBranch===branch&&m.entrypoint===entry,'COMMODITIES_MANIFEST_IDENTITY');
 need(m.files&&typeof m.files==='object'&&!Array.isArray(m.files),'COMMODITIES_MANIFEST_INVALID');
 const entries=Object.entries(m.files);
 need(entries.length===4&&[entry,'scripts/pc-writer/commodities-v11-collector.mjs','scripts/pc-writer/marketparquet-paid-store.mjs','scripts/pc-writer/local-env.mjs'].every(p=>Object.hasOwn(m.files,p)),'COMMODITIES_MANIFEST_INVALID');
 need(!fs.lstatSync(path.join(root,'source')).isSymbolicLink(),'COMMODITIES_SOURCE_LINK');
 const src=fs.realpathSync(path.join(root,'source'));
 need(src.startsWith(root+path.sep),'COMMODITIES_SOURCE_ESCAPE');
 const verified=[];let size=0;
 for(const [rel,expected] of entries){
  need(rel.length<=240&&(/^(scripts\/pc-writer|worker|lib|config|vendor)\/[A-Za-z0-9_.\/-]+$/.test(rel)||rel==='package.json')&&rel.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.endsWith('.')&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x))&&/^[a-f0-9]{64}$/.test(expected),'COMMODITIES_FILE_PATH_INVALID');
  const data=regular(src,rel);size+=data.length;
  need(size<=64*1024*1024,'COMMODITIES_SOURCE_SIZE_LIMIT');
  need(sha(data)===expected,'COMMODITIES_SOURCE_FILE_DRIFT');
  verified.push([rel,data]);
 }
 const dest=path.join(fs.realpathSync(workspace),'commodities-source');
 fs.mkdirSync(dest);
 for(const [rel,data] of verified){
  const target=path.join(dest,...rel.split('/'));
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,data,{flag:'wx'});
 }
 return {sourceRoot:dest,entrypoint:path.join(dest,...entry.split('/')),sourceSha,verifiedFileCount:verified.length};
}
