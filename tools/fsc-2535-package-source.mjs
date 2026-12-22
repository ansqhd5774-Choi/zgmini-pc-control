import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {FSC_PROBE_SOURCE as sourceSha} from '../controller/fsc-2535-probe-contract.mjs';
import {copyApprovedFscSource} from '../controller/fsc-2535-isolated-source.mjs';
const [checkout,out]=process.argv.slice(2).map(x=>path.resolve(x));
const git=(...args)=>execFileSync('git',['-C',checkout,...args]);
if(git('rev-parse','HEAD').toString().trim()!==sourceSha)throw Error('SOURCE_SHA_MISMATCH');
const branch='feat/2535-kr-fear-greed-commercial-data-20261222',entrypoint='scripts/pc-writer/collect-local.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const files={};let total=0;
fs.mkdirSync(out);
for(const record of git('ls-tree','-r','-z',sourceSha).toString().split('\0').filter(Boolean)){
 const [meta,rel]=record.split('\t');if(!(/^(scripts\/pc-writer|worker|lib|config|vendor)\/[A-Za-z0-9_.\/-]+$/.test(rel)||rel==='package.json'))continue;
 if(!/^100(?:644|755) blob /.test(meta))throw Error('SOURCE_NONREGULAR');
 const bytes=git('show',sourceSha+':'+rel);total+=bytes.length;
 if(total>64*1024*1024||Object.keys(files).length>=3000)throw Error('SOURCE_LIMIT');
 const target=path.join(out,'source',rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes,{flag:'wx'});files[rel]=hash(bytes);
}
const raw=JSON.stringify({sourceSha,sourceBranch:branch,entrypoint,files},null,2)+'\n';
fs.writeFileSync(path.join(out,'manifest.json'),raw,{flag:'wx'});
const workspace=fs.mkdtempSync(path.join(path.dirname(out),'fsc-verify-'));
try{
 const verified=copyApprovedFscSource({host:{approvedSources:{[sourceSha]:{root:out,branch,entrypoint,manifestSha256:hash(raw)}}},workspace,sourceSha});
 const url=new URL('file://'+verified.entrypoint).href;
 execFileSync(process.execPath,['--input-type=module','-e','await import(process.argv[1])',url],{cwd:verified.sourceRoot,stdio:'pipe',timeout:60000});
 console.log(JSON.stringify({sourceSha,manifestSha256:hash(raw),verifiedFileCount:verified.verifiedFileCount,totalBytes:total,importVerified:true,operationalWrites:0,publicationAllowed:false}));
}finally{fs.rmSync(workspace,{recursive:true,force:true});}
