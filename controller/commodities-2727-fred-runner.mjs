import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {copyApprovedCommoditiesSource} from './commodities-2727-isolated-source.mjs';
import {executeCommoditiesFred,commoditiesPartition} from './commodities-2727-fred-adapter.mjs';
import {COMMODITIES_PROBE_SOURCE} from './commodities-2727-probe-contract.mjs';
const run=promisify(execFile);
function regular(root,rel,dir=false){
 let p=root;
 for(const part of rel.split('/')){
  p=path.join(p,part);
  if(fs.lstatSync(p).isSymbolicLink())throw Error('COMMODITIES_RUNTIME_LINK');
 }
 const real=fs.realpathSync(p);
 if(!real.startsWith(root+path.sep)||!(dir?fs.statSync(real).isDirectory():fs.statSync(real).isFile()))throw Error('COMMODITIES_RUNTIME_PATH');
 return real;
}
export async function runApprovedCommoditiesFred(input,{host,workspace,dataRoot,exec=run}){
 const ids=commoditiesPartition(input.partition);
 const source=copyApprovedCommoditiesSource({host,workspace,sourceSha:input.sourceSha});
 const temp=path.join(workspace,'commodities-temp');fs.mkdirSync(temp);
 const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,TMPDIR:temp,HOME:temp,USERPROFILE:temp};
 for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
 try{
  const output=await exec(process.execPath,[fileURLToPath(import.meta.url),source.sourceRoot,dataRoot,String(input.partition)],{cwd:source.sourceRoot,env,timeout:85000,maxBuffer:1024*1024,windowsHide:true});
  const r=JSON.parse(output.stdout);
  if(r.sourceSha!==COMMODITIES_PROBE_SOURCE||r.publicationAllowed!==false||r.partition!==input.partition||Object.keys(r.coverage??{}).length!==ids.length||ids.some(id=>!Object.hasOwn(r.coverage,id)))throw Error('COMMODITIES_CHILD_RESULT');
  return r;
 }catch{throw Error('COMMODITIES_CHILD_FAILED');}
}
async function child(sourceRoot,dataRoot,partition){
 const root=fs.realpathSync(dataRoot),source=fs.realpathSync(sourceRoot);
 const base=regular(root,'pc-writer',true);
 regular(base,'providers.env');
 const snapshot=readNativeCoreSnapshotSync({includeInventory:true});
 const selected=snapshot.nativeCore?.selected,inventory=snapshot.selectedReleaseInventory;
 if(snapshot.nativeCore?.status!=='PASS'||selected?.status!=='VERIFIED'||inventory?.status!=='PASS'||inventory.sourceSha!==selected.sourceSha||inventory.manifestSha256!==selected.manifestSha256||!/^[a-f0-9]{40}$/.test(selected.sourceSha))throw Error('COMMODITIES_NATIVE_UNVERIFIED');
 const runtime=regular(path.dirname(root),'projects/core-releases/'+selected.sourceSha,true);
 const quotaFiles=['scripts/pc-writer/quota-fetch.mjs','scripts/pc-writer/quota-ledger.mjs','scripts/pc-writer/quota-policy.mjs','scripts/pc-writer/sec-request-controls.mjs','lib/marketparquet-retirement.mjs'];
 const quotaEvidence=quotaFiles.map(p=>{
  const rows=inventory.files.filter(f=>f.path===p);
  const bytes=fs.readFileSync(regular(runtime,p));
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(rows.length!==1||rows[0].sha256!==sha256||rows[0].size!==bytes.length)throw Error('COMMODITIES_QUOTA_INTEGRITY');
  return {path:p,sha256};
 });
 const {loadLocalProviders}=await import(pathToFileURL(regular(source,'scripts/pc-writer/local-env.mjs')).href);
 const {createQuotaFetch}=await import(pathToFileURL(regular(runtime,'scripts/pc-writer/quota-fetch.mjs')).href);
 const {collectCommoditiesFred}=await import(pathToFileURL(regular(source,'scripts/pc-writer/commodities-v11-collector.mjs')).href);
 const env=loadLocalProviders(base);
 const result=await executeCommoditiesFred({sourceSha:COMMODITIES_PROBE_SOURCE},{base,fredApiKey:env.FRED_API_KEY,createQuotaFetch,collectFred:collectCommoditiesFred,originalFetch:globalThis.fetch,partition});
 return {...result,quotaSourceSha:selected.sourceSha,quotaManifestSha256:selected.manifestSha256,quotaEvidence};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==5)throw Error('COMMODITIES_ARGUMENTS');process.stdout.write(JSON.stringify(await child(process.argv[2],process.argv[3],Number(process.argv[4]))));}
 catch{process.stderr.write('COMMODITIES_CHILD_FAILED\\n');process.exitCode=1;}
}
