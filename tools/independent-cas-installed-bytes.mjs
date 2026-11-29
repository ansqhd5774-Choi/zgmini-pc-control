import {createHash} from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
const runtime=Object.freeze(['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs']);
const sha=b=>createHash('sha256').update(b).digest('hex');
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function directBytes(io,p,limit){
  // Reject symlinks in every existing path component, not just the leaf.
  for(let q=path.dirname(p);;q=path.dirname(q)){
    const st=io.lstatSync(q);
    if(!st.isDirectory()||st.isSymbolicLink())throw Error('UNSAFE_PARENT');
    if(path.dirname(q)===q)break;
  }
  const st=io.lstatSync(p);
  if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>limit)throw Error('UNSAFE_FILE');
  const b=io.readFileSync(p);
  if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('READ_DRIFT');
  return b;
}
// Internal test seam; production caller must use fixed installed root and trusted startup path.
export function inspectInstalledBytes({root,startup,io=fs}){
  const unknown={manifestSha256:null,maintenanceFilesVerified:false,startupHashVerified:false};
  try{
    const manifestPath=path.join(root,'MAINTENANCE_INSTALL.json');
    const bytes=directBytes(io,manifestPath,131072);
    const m=JSON.parse(bytes.toString('utf8'));
    if(m?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!m.files||
       Object.keys(m.files).length!==runtime.length||
       !runtime.every(k=>Object.hasOwn(m.files,k)&&hex(m.files[k]))||!hex(m.startupSha256))return unknown;
    const maintenanceFilesVerified=runtime.every(k=>sha(directBytes(io,path.join(root,k),4194304))===m.files[k]);
    const startupHashVerified=sha(directBytes(io,startup,131072))===m.startupSha256;
    if(!bytes.equals(directBytes(io,manifestPath,131072)))return unknown;
    return {manifestSha256:sha(bytes),maintenanceFilesVerified,startupHashVerified};
  }catch{return unknown;}
}
