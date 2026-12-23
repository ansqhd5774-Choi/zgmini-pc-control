import path from 'node:path';
import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {executeCore8Probe} from './core8-2490-probe-contract.mjs';
import {copyApprovedCore8Source} from './core8-2490-isolated-source.mjs';
const run=promisify(execFile);
const fail=code=>Object.assign(Error(code),{code});
const safe=new Set(['CORE8_CLI_ARGUMENTS','CORE8_QUOTA_INIT_FAILED','CORE8_SQLITE_INIT_FAILED','CORE8_COLLECTION_FAILED','CORE8_SQLITE_READ_FAILED','CORE8_SQLITE_REOPEN_FAILED','CORE8_SERIES_VALIDATION_FAILED','CORE8_PROBE_FAILED']);
export function core8ChildCode(e){
 const lines=String(e?.stderr??'').trim().split(/\r?\n/);
 const code=lines.at(-1);
 if(safe.has(code)||/^CORE8_PROVIDER_HTTP_[45][0-9]{2}$/.test(code))return code;
 return e?.killed?'CORE8_CHILD_TIMEOUT':'CORE8_CHILD_FAILED';
}
export async function runApprovedCore8Probe(input,{host,workspace,exec=run}){
 return executeCore8Probe(input,{runVerifiedSource:async spec=>{
  const source=copyApprovedCore8Source({host,workspace,sourceSha:spec.sourceSha});
  const temp=path.join(workspace,'core8-temp');fs.mkdirSync(temp);
  const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,TMPDIR:temp,HOME:temp,USERPROFILE:temp,ZGMINI_PC_HOME:temp};
  for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
  let output;
  try{output=await exec(process.execPath,[source.entrypoint,...spec.args],{cwd:source.sourceRoot,env,timeout:spec.timeoutSeconds*1000,maxBuffer:1024*1024,windowsHide:true});}
  catch(e){throw fail(core8ChildCode(e));}
  try{return JSON.parse(output.stdout);}catch{throw fail('CORE8_CHILD_RESULT_INVALID');}
 }});
}
