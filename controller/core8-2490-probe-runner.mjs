import path from 'node:path';
import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {executeCore8Probe} from './core8-2490-probe-contract.mjs';
import {copyApprovedCore8Source} from './core8-2490-isolated-source.mjs';
const run=promisify(execFile);
export async function runApprovedCore8Probe(input,{host,workspace,exec=run}){
 return executeCore8Probe(input,{runVerifiedSource:async spec=>{
  let source;
  try{source=copyApprovedCore8Source({host,workspace,sourceSha:spec.sourceSha});}catch(e){if(/^CORE8_[A-Z_]+$/.test(e?.code??''))throw e;throw Object.assign(new Error('CORE8_SOURCE_COPY_FAILED'),{code:'CORE8_SOURCE_COPY_FAILED'});}
  const temp=path.join(workspace,'core8-temp');fs.mkdirSync(temp);
  const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,TMPDIR:temp,HOME:temp,USERPROFILE:temp,ZGMINI_PC_HOME:temp};
  for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
  let output;
  try{output=await exec(process.execPath,[source.entrypoint,...spec.args],{cwd:source.sourceRoot,env,timeout:spec.timeoutSeconds*1000,maxBuffer:1024*1024,windowsHide:true});}
  catch(e){const diagnostic=typeof e?.stderr==='string'?e.stderr.trim():'';
   const safe=new Set(['CORE8_QUOTA_INIT_FAILED','CORE8_SQLITE_INIT_FAILED','CORE8_COLLECTION_FAILED','CORE8_SQLITE_READ_FAILED','CORE8_SQLITE_REOPEN_FAILED','CORE8_SERIES_VALIDATION_FAILED']);
   const code=e?.killed?'CORE8_CHILD_TIMEOUT':e?.code==='ENOENT'?'CORE8_CHILD_SPAWN_FAILED':(safe.has(diagnostic)||/^CORE8_PROVIDER_HTTP_[45][0-9]{2}$/.test(diagnostic))?diagnostic:'CORE8_CHILD_FAILED';throw Object.assign(new Error(code),{code});}
  try{return JSON.parse(output.stdout);}catch{throw Object.assign(new Error('CORE8_CHILD_RESULT_INVALID'),{code:'CORE8_CHILD_RESULT_INVALID'});}
 }});
}
