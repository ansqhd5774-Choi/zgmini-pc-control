import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createGmailProfileOperation} from './gmail-controller-read-operation.mjs';
import {GMAIL_RUNTIME_FILES} from './gmail-runtime-manifest.mjs';
const root='E:/ZGmini';
const files=['gmail_api_bridge.mjs','gmail_api_bridge.py','gmail_api_reader.py','gmail_api_client.py','gmail_oauth_runtime.py'];
const blocked=()=>({status:'BLOCKED',code:'GMAIL_RUNTIME_MANIFEST_UNVERIFIED',operationalWrites:0,d1Writes:0,providerCalls:0,githubCliAttempts:0,terminationVerified:true});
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
export function createGmailDeadline(now=()=>performance.now()){
 const start=now();
 const remaining=()=>Math.max(0,75000-(now()-start));
 let calls=0;
 return Object.freeze({
  remaining,
  assertBridgeBudget(){if(remaining()<35000)throw Error('GMAIL_DEADLINE_EXCEEDED');},
  nextApiTimeout(){
   if(calls>=4||remaining()<1)throw Error('GMAIL_DEADLINE_EXCEEDED');
   calls++;
   return Math.min(10000,Math.floor(remaining()));
  }
 });
}
export function createGmailCallAccounting(){
 let githubCliAttempts=0;
 let gmailHttpAttempts=null;
 return Object.freeze({
  recordGithubCliAttempt(){githubCliAttempts++;},
  acceptBridgeAccounting(value){
   if(value&&Number.isSafeInteger(value.oauthHttpAttempts)&&value.oauthHttpAttempts>=0&&value.oauthHttpAttempts<=1&&Number.isSafeInteger(value.gmailHttpAttempts)&&value.gmailHttpAttempts>=0&&value.gmailHttpAttempts<=1){
    gmailHttpAttempts=value.oauthHttpAttempts+value.gmailHttpAttempts;
   }
  },
  snapshot(){return {providerCalls:gmailHttpAttempts,githubCliAttempts};}
 });
}
export async function runInstalledGmailProfile(request,host){
 const accounting=createGmailCallAccounting();
 const deadline=createGmailDeadline();
 if(!verifyGmailRuntime(host))return blocked();
 try{
  const {createGmailBridge}=await import(pathToFileURL(path.resolve(root,'gmail_api_bridge.mjs')).href);
  deadline.assertBridgeBudget();
  const api=(endpoint,options={})=>{
   const timeout=deadline.nextApiTimeout();
   const args=['api',endpoint,'--method',options.method??'GET'];
   if(options.body)args.push('--input','-');
   accounting.recordGithubCliAttempt();
   try{return JSON.parse(execFileSync('C:/Program Files/GitHub CLI/gh.exe',args,{input:options.body?JSON.stringify(options.body):undefined,encoding:'utf8',timeout,maxBuffer:16*1024*1024,windowsHide:true,stdio:['pipe','pipe','pipe']}));}
   catch(e){if(/\(HTTP 404\)/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});throw Error('GMAIL_PRIVATE_API_FAILED');}
  };
  const result=await createGmailProfileOperation({executeBridge:async request=>{deadline.assertBridgeBudget();const result=await createGmailBridge()(request);accounting.acceptBridgeAccounting(result.accounting);if(deadline.remaining()<1)throw Error('GMAIL_DEADLINE_EXCEEDED');return result;},api})(request);
  // A successful bridge close and CLI return do not attest the Windows process tree.
  // Until a trusted containment receipt exists, retain leases even on success.
  const verified=false;
  return {...result,status:result.status==='UNKNOWN'?'STATE_UNKNOWN':result.status,...accounting.snapshot(),terminationVerified:verified};
 }catch{return {status:'STATE_UNKNOWN',code:'GMAIL_EXECUTION_UNVERIFIED',operationalWrites:0,d1Writes:0,...accounting.snapshot(),terminationVerified:false};}
}
