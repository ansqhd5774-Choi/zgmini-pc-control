import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {stageApprovedSourceBundle,inspectBundleMissingImports,SOURCE_BUNDLE_SCHEMA} from './source-bundle-register.mjs';
const sourceSha='d545a9c6ee4f29d93059d8ac0a372c7b2acd2d3f';
const sourceBranch='feat/2490-us-fund-flows-core8-20261222';
const entrypoint='scripts/pc-writer/fund-flow-core8-cli.mjs';
if(process.argv.length!==4)throw Error('CORE8_PACKAGE_ARGS');
const [checkout,out]=process.argv.slice(2).map(x=>path.resolve(x));
const git=(...args)=>execFileSync('git',['-C',checkout,...args],{maxBuffer:64*1024*1024});
if(git('rev-parse','HEAD').toString().trim()!==sourceSha)throw Error('SOURCE_SHA_MISMATCH');
const tree=new Map(git('ls-tree','-r','-z',sourceSha).toString().split('\0').filter(Boolean).map(r=>{const [meta,rel]=r.split('\t');return [rel,meta]}));
const hash=b=>createHash('sha256').update(b).digest('hex');
const files={},sourceFiles={},pending=[entrypoint];let total=0;
while(pending.length){
 const rel=pending.pop();
 if(Object.hasOwn(files,rel))continue;
 if(!/^(scripts\/pc-writer|worker|lib|config|vendor)\//.test(rel)||!/^100(?:644|755) blob /.test(tree.get(rel)??'')||! /\.(?:mjs|js|json|cjs)$/.test(rel))throw Error('CORE8_DEPENDENCY_DENIED:'+rel);
 const bytes=git('show',sourceSha+':'+rel);total+=bytes.length;
 if(total>64*1024*1024||Object.keys(files).length>=3000)throw Error('SOURCE_LIMIT');
 sourceFiles[rel]=bytes;files[rel]=hash(bytes);
 for(const m of bytes.toString('utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"]+)['"]/g)){
  const spec=m[1];
  if(spec.startsWith('.'))pending.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel),spec)));
  else if(!spec.startsWith('node:'))throw Error('CORE8_EXTERNAL_DEPENDENCY:'+spec);
 }
}
const ordered=Object.fromEntries(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)));
const manifestBytes=Buffer.from(JSON.stringify({schema:SOURCE_BUNDLE_SCHEMA,sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha,sourceBranch,entrypoint,files:ordered},null,2)+'\n');
stageApprovedSourceBundle({manifestBytes,sourceFiles,stageBundle:out});
const missing=inspectBundleMissingImports({sourceRoot:path.join(out,'source'),files:Object.keys(files)});
if(missing.length)throw Error('CORE8_MISSING_IMPORTS:'+JSON.stringify(missing));
console.log(JSON.stringify({sourceSha,manifestSha256:hash(manifestBytes),fileCount:Object.keys(files).length,totalBytes:total,missingImports:0,operationalWrites:0,publicationAllowed:false}));
