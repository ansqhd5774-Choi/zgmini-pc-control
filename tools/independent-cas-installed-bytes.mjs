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
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>limit)throw Error('UNSAFE_FILE');
  const b=io.readFileSync(p);
  if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('READ_DRIFT');
  return b;
}
// Internal test seam; production caller must use fixed installed root and trusted startup path.
export function inspectInstalledBytes({root,startup,io=fs,includeRuntimeHashes=false}){
  const unknown={manifestSha256:null,sourceSha:null,startupSha256:null,maintenanceFilesVerified:false,startupHashVerified:false,...(includeRuntimeHashes?{runtimeSha256:null}:{})};
  try{
    const manifestPath=path.join(root,'MAINTENANCE_INSTALL.json');
    const bytes=directBytes(io,manifestPath,131072);
    const m=JSON.parse(bytes.toString('utf8'));
    if(m?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!m.files||
       Object.keys(m.files).length!==runtime.length||
       !runtime.every(k=>Object.hasOwn(m.files,k)&&hex(m.files[k]))||!hex(m.startupSha256))return unknown;
    // Exact preimage consumers need a valid generation identity as well as bytes.
    if(includeRuntimeHashes&&(typeof m.sourceSha!=='string'||!/^[a-f0-9]{40}$/.test(m.sourceSha)))return unknown;
    const runtimeBytes=new Map();
    let maintenanceFilesVerified=true;
    for(const rel of runtime){
      const observed=directBytes(io,path.join(root,rel),4194304);
      runtimeBytes.set(rel,observed);
      if(sha(observed)!==m.files[rel])maintenanceFilesVerified=false;
    }
    const startupBytes=directBytes(io,startup,131072);
    const startupHashVerified=sha(startupBytes)===m.startupSha256;
    if(!maintenanceFilesVerified||!startupHashVerified)return unknown;

    // A manifest reread alone does not make the tree observation stable:
    // a runtime file or Startup can change after its first hash was computed.
    // Bind the result to a second direct read of every byte-verified file.
    for(const rel of runtime){
      const current=directBytes(io,path.join(root,rel),4194304);
      if(!current.equals(runtimeBytes.get(rel)))return unknown;
    }
    if(!directBytes(io,startup,131072).equals(startupBytes))return unknown;
    if(!bytes.equals(directBytes(io,manifestPath,131072)))return unknown;
    return {manifestSha256:sha(bytes),sourceSha:m.sourceSha,startupSha256:m.startupSha256,maintenanceFilesVerified:true,startupHashVerified:true,
      ...(includeRuntimeHashes?{runtimeSha256:Object.fromEntries(runtime.map(rel=>[rel,sha(runtimeBytes.get(rel))]))}:{})};
  }catch{return unknown;}
}
