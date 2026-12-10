// Fixed local-only communication smoke test; no request-supplied command or prompt.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const ROOT='E:\\ZGmini\\runtime\\cline-cli';
const NODE='E:\\ZGmini\\runtime\\node.exe';
const PROMPT='Communication test. Reply ZGMINI_AUTO_OK and finish normally. No shell commands or file operations.';
const EXPECTED='ZGMINI_AUTO_OK';
const MODEL='qwen3:8b';
const LIMIT=2*1024*1024;
export function parseClineSmoke(stdout,exitCode){
 const base={operationalWrites:0,providerCalls:0,d1Writes:0};
 if(exitCode!==0)return {...base,status:'STATE_UNKNOWN',code:'CLINE_EXIT_NONZERO'};
 if(typeof stdout!=='string'||Buffer.byteLength(stdout)>LIMIT)return {...base,status:'STATE_UNKNOWN',code:'CLINE_OUTPUT_LIMIT'};
 const events=[];for(const line of stdout.split(/\r?\n/)){if(!line.trim())continue;try{events.push(JSON.parse(line));}catch{return {...base,status:'STATE_UNKNOWN',code:'CLINE_JSON_INVALID'};}}
 const results=events.filter(e=>e?.type==='run_result');
 const tools=events.filter(e=>e?.type==='agent_event'&&e.event?.type==='content_start'&&e.event?.contentType==='tool');
 if(tools.length)return {...base,status:'STATE_UNKNOWN',code:'CLINE_UNEXPECTED_TOOL_EVENT'};
 if(results.length!==1)return {...base,status:'STATE_UNKNOWN',code:'CLINE_RESULT_COUNT_INVALID'};
 const r=results[0];
 if(r.finishReason!=='completed'||r.text!==EXPECTED||r.model?.provider!=='ollama'||r.model?.id!==MODEL||r.usage?.totalCost!==0||!Number.isSafeInteger(r.durationMs)||r.durationMs<0||!Number.isSafeInteger(r.iterations)||r.iterations<1)
  return {...base,status:'STATE_UNKNOWN',code:'CLINE_RESULT_MISMATCH'};
 return {...base,status:'PASS',code:'CLINE_FIXED_COMMUNICATION_VERIFIED',clineMessageSent:true,modelInferenceCalls:r.iterations,modelId:MODEL,response:EXPECTED,durationMs:r.durationMs,exitCode:0,toolCalls:0,totalCost:0};
}
// A fixed executable and argv only. No shell invocation, arbitrary request arguments,
// credential-bearing environment inheritance, or operating-repository working directory.
// The CLI approval flag is not an OS sandbox. This smoke is deliberately not a general task executor.
export async function runClineFixedCommunication({platform=process.platform,spawnImpl=spawn,fsImpl=fs,env=process.env}={}){
 const fail=code=>({status:'STATE_UNKNOWN',code,operationalWrites:0,providerCalls:0,d1Writes:0});
 if(platform!=='win32')return fail('CLINE_WINDOWS_REQUIRED');
 let cwd,entry;
 try{
  const pkg=path.win32.join(ROOT,'node_modules','cline','package.json');
  const p=JSON.parse(fsImpl.readFileSync(pkg,'utf8'));
  if(p.name!=='cline'||p.version!=='3.0.76')return fail('CLINE_VERSION_NOT_PINNED');
  const bin=typeof p.bin==='string'?p.bin:p.bin?.cline;
  if(typeof bin!=='string'||!bin)return fail('CLINE_ENTRY_INVALID');
  const pkgRoot=fsImpl.realpathSync(path.win32.dirname(pkg));
  entry=fsImpl.realpathSync(path.win32.resolve(pkgRoot,bin));
  const rel=path.win32.relative(pkgRoot,entry);
  if(!rel||rel.startsWith('..')||path.win32.isAbsolute(rel)||!fsImpl.statSync(entry).isFile()||!fsImpl.statSync(NODE).isFile())return fail('CLINE_ENTRY_INVALID');
  cwd=fsImpl.mkdtempSync(path.join(os.tmpdir(),'ZGMINI-CLINE-FIXED-'));
 }catch{return fail('CLINE_LOCAL_PREFLIGHT_FAILED');}
 const clean={};for(const k of ['SystemRoot','WINDIR','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE','HOMEDRIVE','HOMEPATH','COMSPEC','ProgramFiles','ProgramFiles(x86)','ProgramData','USERNAME','OS','PROCESSOR_ARCHITECTURE'])if(typeof env[k]==='string')clean[k]=env[k];
 clean.Path='E:\\ZGmini\\runtime;'+ROOT+';'+path.win32.join(clean.SystemRoot||'C:\\Windows','System32');
 const args=[entry,'--provider','ollama','--model',MODEL,'--auto-approve','false','--timeout','180','--cwd',cwd,'--json',PROMPT];
 return await new Promise(resolve=>{
  let child,done=false,output=Buffer.alloc(0),timer;
  const finish=r=>{if(done)return;done=true;clearTimeout(timer);resolve(r);};
  // Keep the child referenced for the existing worker process-tree timeout handling.
  const stop=code=>{try{child?.kill();}catch{}finish(fail(code));};
  timer=setTimeout(()=>stop('CLINE_TIMEOUT'),195000);
  try{
   child=spawnImpl(NODE,args,{cwd,env:clean,windowsHide:true,shell:false,stdio:['ignore','pipe','ignore']});
   child.stdout.on('data',chunk=>{if(done)return;const b=Buffer.from(chunk);if(output.length+b.length>LIMIT)return stop('CLINE_OUTPUT_LIMIT');output=Buffer.concat([output,b]);});
   child.once('error',()=>finish(fail('CLINE_SPAWN_FAILED')));
   child.once('close',(code,signal)=>finish(signal?fail('CLINE_SIGNAL'):parseClineSmoke(output.toString('utf8'),code)));
  }catch{finish(fail('CLINE_SPAWN_FAILED'));}
 });
}
