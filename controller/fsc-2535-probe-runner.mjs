import path from 'node:path';
import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {executeFscProbe} from './fsc-2535-probe-contract.mjs';
import {copyApprovedFscSource} from './fsc-2535-isolated-source.mjs';
const run=promisify(execFile);
export async function runApprovedFscProbe(input,{host,workspace,dataRoot,exec=run}){
 return executeFscProbe(input,{runVerifiedSource:async spec=>{
  const source=copyApprovedFscSource({host,workspace,sourceSha:spec.sourceSha});
  const base=path.join(dataRoot,'pc-writer');
  if(!fs.statSync(path.join(base,'providers.env')).isFile())throw Error('FSC_PROVIDER_FILE_MISSING');
  const temp=path.join(workspace,'fsc-temp');fs.mkdirSync(temp);
  const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,HOME:temp,USERPROFILE:temp,ZGMINI_PC_HOME:base};
  for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
  let output;
  try{output=await exec(process.execPath,[source.entrypoint,...spec.args],{cwd:source.sourceRoot,env,timeout:spec.timeoutSeconds*1000,maxBuffer:1024*1024,windowsHide:true});}
  catch{throw Error('FSC_CHILD_FAILED');}
  try{return JSON.parse(output.stdout);}catch{throw Error('FSC_CHILD_RESULT_INVALID');}
 }});
}
