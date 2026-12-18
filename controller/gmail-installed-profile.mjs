import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createGmailProfileOperation} from './gmail-controller-read-operation.mjs';
import {GMAIL_RUNTIME_FILES} from './gmail-runtime-manifest.mjs';
const root='E:/ZGmini';
const files=['gmail_api_bridge.mjs','gmail_api_bridge.py','gmail_api_reader.py','gmail_api_client.py','gmail_oauth_runtime.py'];
const blocked=()=>({status:'BLOCKED',code:'GMAIL_RUNTIME_MANIFEST_UNVERIFIED',operationalWrites:0,d1Writes:0,providerCalls:0});
export function verifyGmailRuntime(host,{runtimeRoot=root,io=fs,pins=GMAIL_RUNTIME_FILES}={}){
 const installed=['gmail-installed-profile.mjs','gmail-runtime-manifest.mjs','gmail-controller-read-operation.mjs','gmail-read-adapter.mjs'];
 if(!installed.every(name=>/^[a-f0-9]{64}$/.test(host?.controllerFiles?.['controller/'+name]??'')))return false;
 if(!pins||Object.keys(pins).sort().join(',')!==[...files].sort().join(','))return false;
 try{
  for(const name of files){
   const file=path.resolve(runtimeRoot,name),st=io.lstatSync(file);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||path.relative(file,io.realpathSync.native(file))!==''||!/^[a-f0-9]{64}$/.test(pins[name])||createHash('sha256').update(io.readFileSync(file)).digest('hex')!==pins[name])return false;
  }
  return true;
 }catch{return false;}
}
export async function runInstalledGmailProfile(request,host){
 if(!verifyGmailRuntime(host))return blocked();
 try{
  const {createGmailBridge}=await import(pathToFileURL(path.resolve(root,'gmail_api_bridge.mjs')).href);
  const api=(endpoint,options={})=>{
   const args=['api',endpoint,'--method',options.method??'GET'];
   if(options.body)args.push('--input','-');
   try{return JSON.parse(execFileSync('C:/Program Files/GitHub CLI/gh.exe',args,{input:options.body?JSON.stringify(options.body):undefined,encoding:'utf8',timeout:20000,maxBuffer:16*1024*1024,windowsHide:true,stdio:['pipe','pipe','pipe']}));}
   catch(e){if(/\(HTTP 404\)/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});throw Error('GMAIL_PRIVATE_API_FAILED');}
  };
  return await createGmailProfileOperation({executeBridge:createGmailBridge(),api})(request);
 }catch{return {status:'STATE_UNKNOWN',code:'GMAIL_EXECUTION_UNVERIFIED',operationalWrites:0,d1Writes:0,providerCalls:null};}
}
