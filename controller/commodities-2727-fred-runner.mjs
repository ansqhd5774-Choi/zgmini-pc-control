import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {copyApprovedCommoditiesSource} from './commodities-2727-isolated-source.mjs';
import {executeCommoditiesFred} from './commodities-2727-fred-adapter.mjs';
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
 const source=copyApprovedCommoditiesSource({host,workspace,sourceSha:input.sourceSha});
 const temp=path.join(workspace,'commodities-temp');fs.mkdirSync(temp);
 const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,TMPDIR:temp,HOME:temp,USERPROFILE:temp};
 for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
 try{
  const output=await exec(process.execPath,[fileURLToPath(import.meta.url),source.sourceRoot,dataRoot],{cwd:source.sourceRoot,env,timeout:500000,maxBuffer:1024*1024,windowsHide:true});
  const r=JSON.parse(output.stdout);
  if(r.sourceSha!==COMMODITIES_PROBE_SOURCE||r.publicationAllowed!==false||Object.keys(r.coverage??{}).length!==23)throw Error('COMMODITIES_CHILD_RESULT');
  return r;
 }catch{throw Error('COMMODITIES_CHILD_FAILED');}
}
async function child(sourceRoot,dataRoot){
 const root=fs.realpathSync(dataRoot),source=fs.realpathSync(sourceRoot);
 const base=regular(root,'pc-writer',true);
 regular(base,'providers.env');
 const runtime=regular(path.dirname(root),'projects/zgmini-earnings-history-pc-release',true);
 const {loadLocalProviders}=await import(pathToFileURL(regular(source,'scripts/pc-writer/local-env.mjs')).href);
 const {createQuotaFetch}=await import(pathToFileURL(regular(runtime,'scripts/pc-writer/quota-fetch.mjs')).href);
 const {collectCommoditiesFred}=await import(pathToFileURL(regular(source,'scripts/pc-writer/commodities-v11-collector.mjs')).href);
 const env=loadLocalProviders(base);
 return executeCommoditiesFred({sourceSha:COMMODITIES_PROBE_SOURCE},{base,fredApiKey:env.FRED_API_KEY,createQuotaFetch,collectFred:collectCommoditiesFred,originalFetch:globalThis.fetch});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('COMMODITIES_ARGUMENTS');process.stdout.write(JSON.stringify(await child(process.argv[2],process.argv[3])));}
 catch{process.stderr.write('COMMODITIES_CHILD_FAILED\\n');process.exitCode=1;}
}
