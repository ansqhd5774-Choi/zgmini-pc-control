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
export function core8FailureEvidence(code,value){
 const ids=['SOFR','SRF','REPO-DVP_OV_LE30-P','REPO-DVP_OV_G30-P'];
 const i=ids.indexOf(value?.seriesId);
 if(i<0||value.provider!==(i<2?'NY_FED':'OFR')||!Number.isInteger(value.httpStatus)||!/^CORE8_PROVIDER_HTTP_[45][0-9]{2}$/.test(code)||code!=='CORE8_PROVIDER_HTTP_'+value.httpStatus||value.providerCalls!==i+1)return null;
 return {provider:value.provider,seriesId:value.seriesId,httpStatus:value.httpStatus,providerCalls:value.providerCalls};
}
export function core8ChildFailure(e){
 const code=core8ChildCode(e);
 let evidence=null;
 try{const lines=String(e?.stderr??'').trim().split(/\r?\n/);const raw=lines.at(-2);if(raw&&raw.length<=512)evidence=core8FailureEvidence(code,JSON.parse(raw));}catch{}
 return Object.assign(fail(code),{providerFailure:evidence});
}
export async function runApprovedCore8Probe(input,{host,workspace,dataRoot,exec=run}){
 return executeCore8Probe(input,{runVerifiedSource:async spec=>{
  const source=copyApprovedCore8Source({host,workspace,sourceSha:spec.sourceSha});
  const temp=path.join(workspace,'core8-temp');fs.mkdirSync(temp);
  const env={PATH:path.dirname(process.execPath),TEMP:temp,TMP:temp,TMPDIR:temp,HOME:temp,USERPROFILE:temp,ZGMINI_PC_HOME:temp};
  for(const k of ['SystemRoot','ComSpec'])if(process.env[k])env[k]=process.env[k];
  let args=spec.args;
  if(spec.args[0]==='--backtest'){
   if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))throw fail('CORE8_DB_PATH');
   const home=path.join(dataRoot,'pc-writer'),storage=path.join(home,'storage'),file=path.join(storage,'core.sqlite');
   for(const dir of [dataRoot,home,storage]){const st=fs.lstatSync(dir);if(st.isSymbolicLink()||!st.isDirectory())throw fail('CORE8_DB_PATH');}
   const st=fs.lstatSync(file);if(st.isSymbolicLink()||!st.isFile())throw fail('CORE8_DB_PATH');
   args=[...args,file];
  }
  let output;
  try{output=await exec(process.execPath,[source.entrypoint,...args],{cwd:source.sourceRoot,env,timeout:spec.timeoutSeconds*1000,maxBuffer:1024*1024,windowsHide:true});}
  catch(e){throw core8ChildFailure(e);}
  try{return JSON.parse(output.stdout);}catch{throw fail('CORE8_CHILD_RESULT_INVALID');}
 }});
}
