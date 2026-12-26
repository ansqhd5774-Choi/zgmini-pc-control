import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {FSC_PROBE_SOURCE,FSC_KONEX_SOURCE,FSC_KONEX_REPLAY_SOURCE,FSC_KONEX_STAGED_SOURCE,fscApprovedBranch} from '../controller/fsc-2535-probe-contract.mjs';
import {copyApprovedFscSource} from '../controller/fsc-2535-isolated-source.mjs';
import {stageApprovedSourceBundle,planSourceBundleRegistration,inspectBundleMissingImports,SOURCE_BUNDLE_SCHEMA,SOURCE_BUNDLE_APPROVAL_SCHEMA} from './source-bundle-register.mjs';
const [checkout,out]=process.argv.slice(2,4).map(x=>path.resolve(x));
const sourceSha=process.argv[4]??FSC_PROBE_SOURCE;
const branch=fscApprovedBranch(sourceSha);
if(!branch)throw Error('SOURCE_SHA_NOT_APPROVED');
const git=(...args)=>execFileSync('git',['-C',checkout,...args]);
if(git('rev-parse','HEAD').toString().trim()!==sourceSha)throw Error('SOURCE_SHA_MISMATCH');
const entrypoint='scripts/pc-writer/fsc-2535-cli.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const files={},sourceFiles={};let total=0;
const allowed=[entrypoint,'scripts/pc-writer/fsc-2535-probe-local.mjs','scripts/pc-writer/fsc-2535-probe.mjs','scripts/pc-writer/local-env.mjs'];
if([FSC_KONEX_SOURCE,FSC_KONEX_REPLAY_SOURCE,FSC_KONEX_STAGED_SOURCE].includes(sourceSha))allowed.push('worker/korea-rev7-fsc.mjs');
if([FSC_KONEX_REPLAY_SOURCE,FSC_KONEX_STAGED_SOURCE].includes(sourceSha))allowed.push('scripts/pc-writer/konex-replay-readonly.mjs','worker/korea-rev7-fsc-store.mjs','worker/korea-rev7-konex-replay.mjs','worker/korea-rev7-market-engine.mjs','worker/korea-rev7-konex-index.mjs','worker/korea-rev7-engine.mjs');

if(sourceSha===FSC_KONEX_STAGED_SOURCE)allowed.push('scripts/pc-writer/konex-backfill-input.mjs');
for(const record of git('ls-tree','-r','-z',sourceSha).toString().split('\0').filter(Boolean)){
 const [meta,rel]=record.split('\t');if(!allowed.includes(rel))continue;
 if(/\.(?:exe|dll|node|cmd|bat|ps1|sh)$/i.test(rel)||/(^|\/)(?:\.git|\.github)(?:\/|$)/.test(rel)){console.log(JSON.stringify({excludedByBundlePolicy:rel}));continue;}
 if(!/^100(?:644|755) blob /.test(meta))throw Error('SOURCE_NONREGULAR');
 const bytes=git('show',sourceSha+':'+rel);total+=bytes.length;
 if(total>64*1024*1024||Object.keys(files).length>=3000)throw Error('SOURCE_LIMIT');
 sourceFiles[rel]=bytes;files[rel]=hash(bytes);
}
const raw=JSON.stringify({schema:SOURCE_BUNDLE_SCHEMA,sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha,sourceBranch:branch,entrypoint,files},null,2)+'\n';
if(Object.keys(files).length!==allowed.length)throw Error('SOURCE_FILE_COUNT');
const manifestBytes=Buffer.from(raw);
if([FSC_KONEX_SOURCE,FSC_KONEX_STAGED_SOURCE].includes(sourceSha)){
 const expected=fs.readFileSync(new URL('../approvals/source-bundles/manifests/'+sourceSha+'.json',import.meta.url));
 if(!manifestBytes.equals(expected))throw Error('SOURCE_MANIFEST_DRIFT');
}
console.log(JSON.stringify({sourceManifest:JSON.parse(raw),manifestSha256:hash(raw)}));
const installedControllerSha='231819afa831308993ed3d521bf271cec881a669';
const hostPath=path.join(path.dirname(out),'fixture-host.json');
const approval={schema:SOURCE_BUNDLE_APPROVAL_SCHEMA,operation:'pc-source-bundle-register',scope:'HOST_APPROVED_SOURCES_SINGLE_CAS_ONLY',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha,sourceBranch:branch,entrypoint,sourceManifestSha256:hash(raw),stageBundle:out,hostPath,installedControllerSha};
try{
 stageApprovedSourceBundle({manifestBytes,sourceFiles,stageBundle:out});
 const plan=planSourceBundleRegistration({hostBytes:Buffer.from(JSON.stringify({schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:installedControllerSha,approvedSources:{}})),manifestBytes,approval,stageBundle:out});
 console.log(JSON.stringify({registrationPlanVerified:true,fileCount:plan.fileCount,manifestSha256:plan.sourceManifestSha256}));
}catch(error){
 if(fs.existsSync(path.join(out,'source')))console.log(JSON.stringify({registrationPlanVerified:false,missingImports:inspectBundleMissingImports({sourceRoot:path.join(out,'source'),files:Object.keys(files)}).slice(0,100)}));
 throw error;
}
const workspace=fs.mkdtempSync(path.join(path.dirname(out),'fsc-verify-'));
try{
 const verified=copyApprovedFscSource({host:{approvedSources:{[sourceSha]:{root:out,branch,entrypoint,manifestSha256:hash(raw)}}},workspace,sourceSha});
 const url=pathToFileURL(verified.entrypoint).href;
 const imports=sourceSha===FSC_KONEX_SOURCE?[url,pathToFileURL(path.join(verified.sourceRoot,'scripts/pc-writer/fsc-2535-probe-local.mjs')).href]:[url];
 if([FSC_KONEX_REPLAY_SOURCE,FSC_KONEX_STAGED_SOURCE].includes(sourceSha))imports.push(pathToFileURL(path.join(verified.sourceRoot,'scripts/pc-writer/konex-replay-readonly.mjs')).href);
 execFileSync(process.execPath,['--input-type=module','-e','for(const url of process.argv.slice(1))await import(url)',...imports],{cwd:verified.sourceRoot,stdio:'pipe',timeout:60000});
 console.log(JSON.stringify({sourceSha,manifestSha256:hash(raw),verifiedFileCount:verified.verifiedFileCount,totalBytes:total,importVerified:true,operationalWrites:0,publicationAllowed:false}));
}finally{fs.rmSync(workspace,{recursive:true,force:true});}
