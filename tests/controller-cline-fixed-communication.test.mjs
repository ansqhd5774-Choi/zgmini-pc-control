import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {parseClineSmoke,runClineFixedCommunication} from '../controller/cline-fixed-communication.mjs';
import {runOperation} from '../controller/operations.mjs';
const good={type:'run_result',finishReason:'completed',text:'ZGMINI_AUTO_OK',model:{id:'qwen3:8b',provider:'ollama'},usage:{totalCost:0},durationMs:84757,iterations:1};
const encode=(...rows)=>rows.map(JSON.stringify).join('\n');
test('actual observed result shape accepted',()=>{
 const r=parseClineSmoke(encode(good),0);assert.equal(r.status,'PASS');assert.equal(r.response,'ZGMINI_AUTO_OK');assert.equal(r.modelInferenceCalls,1);
});
test('reject wrong provider, model, response, cost, completion, exit, duplicate and invalid JSON',()=>{
 for(const r of [{...good,model:{id:'qwen3:8b',provider:'cloud'}},{...good,text:'wrong'},{...good,model:{id:'other',provider:'ollama'}},{...good,usage:{totalCost:1}},{...good,finishReason:'timeout'}])assert.notEqual(parseClineSmoke(encode(r),0).status,'PASS');
 assert.equal(parseClineSmoke(encode(good),1).code,'CLINE_EXIT_NONZERO');
 assert.equal(parseClineSmoke(encode(good,good),0).code,'CLINE_RESULT_COUNT_INVALID');
 assert.equal(parseClineSmoke('not json',0).code,'CLINE_JSON_INVALID');
 assert.equal(parseClineSmoke(encode({type:'agent_event',event:{type:'content_start',contentType:'tool',toolName:'execute_command'}},good),0).code,'CLINE_UNEXPECTED_TOOL_EVENT');
});
test('registration and non-Windows refusal',async()=>{
 const p=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(p.operations['cline-fixed-communication'],{grade:'A',timeoutSeconds:240,resource:'heavy',minimumFreeMiB:1536});
 assert.equal((await runOperation({operation:'cline-fixed-communication'},{clineFixedCommunicationOptions:{platform:'linux'}})).code,'CLINE_WINDOWS_REQUIRED');
});
test('fixed invocation excludes request commands and inherited token, returns parsed result',async()=>{
 const fsImpl={readFileSync:()=>JSON.stringify({name:'cline',version:'3.0.76',bin:{cline:'bin/cli.js'}}),realpathSync:x=>x,statSync:()=>({isFile:()=>true}),mkdtempSync:()=> 'C:\\Temp\\test'};
 const r=await runClineFixedCommunication({platform:'win32',fsImpl,env:{SystemRoot:'C:\\Windows',GH_TOKEN:'secret'},spawnImpl:(exe,args,opts)=>{
  assert.equal(exe,'E:\\ZGmini\\runtime\\node.exe');assert.equal(opts.shell,false);assert.equal(opts.env.GH_TOKEN,undefined);
  assert.deepEqual(args.slice(1,9),['--provider','ollama','--model','qwen3:8b','--auto-approve','false','--timeout','180']);
  assert.equal(opts.cwd,'C:\\Temp\\test');assert.match(args.at(-1),/ZGMINI_AUTO_OK/);
  const child=new EventEmitter();child.stdout=new EventEmitter();queueMicrotask(()=>{child.stdout.emit('data',Buffer.from(encode(good)));child.emit('close',0,null)});return child;
 }});assert.equal(r.status,'PASS');
});
