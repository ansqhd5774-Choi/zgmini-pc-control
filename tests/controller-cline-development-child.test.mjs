import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SDK_DIR, SDK_SOURCE_SHA, SDK_HASHES, verifyPinnedSdk } from '../controller/cline-development-sdk-integrity.mjs';
import { readDevelopmentInput, evaluateDevelopmentInput } from '../controller/cline-development-child.mjs';
import { NODE, CHILD, executeBoundHost } from '../controller/cline-development-host.mjs';

const sha = text=>createHash('sha256').update(text,'utf8').digest('hex');
const file='lib/synthetic.mjs';
const original='export const value=1;\n';
const replacement='export const value=2;\n';
function fixture(){
  const request={schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',requestId:'synthetic-6568',issueNumber:6568,sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:SDK_SOURCE_SHA,targetBranch:'codex/synthetic-6568',operation:'development-patch',allowedFiles:[file],testProfile:'node-focused',instruction:'Change synthetic value to 2.'};
  const spec={requestId:request.requestId,issueNumber:request.issueNumber,sourceRepository:request.sourceRepository,sourceSha:request.sourceSha,targetBranch:request.targetBranch,operation:request.operation,approvedAllowedFiles:[file],testProfile:request.testProfile,instruction:request.instruction};
  return {request,spec,originals:{sourceSha:request.sourceSha,files:[{path:file,mode:'100644',content:original}]}};
}
function isolatedCopy(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'zg6568-integrity-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const dest=path.join(root,'sdk');
  fs.mkdirSync(dest);
  for(const name of Object.keys(SDK_HASHES)){
    fs.copyFileSync(
      path.join(SDK_DIR,name),
      path.join(dest,name)
    );
  }
  return path.join(root,'sdk');
}
function fakeAgent(input, mutate=x=>x){
  const state={loads:0,runs:0};
  const model=Object.freeze({kind:'fake-prebuilt-ollama-model'});
  class Agent{
    constructor(options){
      assert.equal(options.model,model);
      assert.deepEqual(options.tools,[]);
      assert.deepEqual(options.modelTools,[]);
      assert.deepEqual(options.extensions,[]);
      assert.equal(options.maxIterations,1);
    }
    async run(prompt){
      state.runs++;
      const outputText=JSON.stringify({schema:'ZGMINI_CLINE_PATCH_V1',requestId:input.request.requestId,sourceSha:input.request.sourceSha,changes:[{path:file,beforeSha256:sha(original),content:replacement}]});
      return mutate({status:'completed',iterations:1,usage:{totalCost:0},outputText,messages:[{role:'user',content:[{type:'text',text:prompt}]},{role:'assistant',content:[{type:'text',text:outputText}]}]});
    }
  }
  return {state,dependencies:{loadSdk:async()=>{
    state.loads++;
    return {
      Agent,
      createGateway(config){
        assert.deepEqual(config.providerConfigs,[{
          providerId:'ollama',
          modelId:'qwen3:8b',
          baseUrl:'http://127.0.0.1:11434',
          timeoutMs:180000
        }]);
        return {createAgentModel(selection){
          assert.deepEqual(selection,{providerId:'ollama',modelId:'qwen3:8b'});
          return model;
        }};
      }
    };
  },now:()=>0}};
}

test('01 four exact pinned SDK files',()=>assert.deepEqual(verifyPinnedSdk(),{status:'PASS',code:'SDK_SOURCE_VERIFIED',sourceSha:SDK_SOURCE_SHA,verified:4}));
test('02 tampered source refused',t=>{const dir=isolatedCopy(t);fs.appendFileSync(path.join(dir,'cline-development-sdk.mjs'),'\n// tampered');assert.equal(verifyPinnedSdk(dir).code,'SDK_HASH_MISMATCH');});
test('03 missing source refused',t=>{const dir=isolatedCopy(t);fs.unlinkSync(path.join(dir,'cline-development-adapter.mjs'));assert.equal(verifyPinnedSdk(dir).code,'SDK_FILE_SET_MISMATCH');});
test('04 extra source refused',t=>{const dir=isolatedCopy(t);fs.writeFileSync(path.join(dir,'unexpected.mjs'),'');assert.equal(verifyPinnedSdk(dir).code,'SDK_FILE_SET_MISMATCH');});
test('05 invalid JSON rejected',async()=>assert.equal((await readDevelopmentInput(Readable.from(['{']))).code,'INVALID_INPUT_JSON'));
test('06 invalid UTF-8 rejected',async()=>assert.equal((await readDevelopmentInput(Readable.from([Buffer.from([0xff])]))).code,'INVALID_INPUT_JSON'));
test('07 input limit enforced',async()=>assert.equal((await readDevelopmentInput(Readable.from([Buffer.alloc(512*1024),Buffer.from('x')]))).code,'INPUT_LIMIT'));
test('08 envelope rejects extra options',async()=>assert.equal((await evaluateDevelopmentInput({...fixture(),loadAgent:'denied'})).code,'INVALID_INPUT_ENVELOPE'));
test('09 spec mismatch prevents SDK load',async()=>{const input=fixture();const f=fakeAgent(input);input.request.instruction='not approved';assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'INVALID_INSTRUCTION');assert.equal(f.state.loads,0);});
test('10 real child entry blocked before approval binding',()=>{const child=fileURLToPath(new URL('../controller/cline-development-child.mjs',import.meta.url));const result=spawnSync(process.execPath,[child],{input:JSON.stringify(fixture()),encoding:'utf8',timeout:10000,windowsHide:true,env:{SystemRoot:process.env.SystemRoot||'',WINDIR:process.env.WINDIR||'',DO_NOT_TRACK:'1',CLINE_TELEMETRY_DISABLED:'1'}});assert.ifError(result.error);assert.equal(result.status,0);assert.equal(result.stderr,'');assert.deepEqual(JSON.parse(result.stdout),{status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'});});
test('11 real pinned SDK with fake Agent validates proposal',async()=>{const input=fixture();const f=fakeAgent(input);const out=await evaluateDevelopmentInput(input,f.dependencies);assert.equal(out.status,'ADAPTER_PROPOSAL_VALID');assert.equal(out.patch.status,'PATCH_VALID');assert.equal(out.patch.changes[0].beforeSha256,sha(original));assert.equal(out.patch.changes[0].afterSha256,sha(replacement));assert.equal(f.state.loads,1);assert.equal(f.state.runs,1);});
test('12 tool transcript rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>{r.messages[1].content.push({type:'tool_use',name:'synthetic'});return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'SDK_TRANSCRIPT_INVALID');});
test('13 nonzero cost rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>({...r,usage:{totalCost:1}}));assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'SDK_RESULT_MISMATCH');});
test('14 wrong patch preimage rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>{const proposal=JSON.parse(r.outputText);proposal.changes[0].beforeSha256='0'.repeat(64);r.outputText=JSON.stringify(proposal);r.messages[1].content[0].text=r.outputText;return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'PATCH_PREIMAGE_MISMATCH');});


test('15 real Host to Child process retains authorization block', async () => {
  let created;
  let cleanupCount=0;
  let spawnCount=0;
  const result=await executeBoundHost(fixture(),{
    spawn(executable,argv,options){
      assert.equal(executable,NODE);
      assert.deepEqual(argv,[CHILD]);
      assert.equal(options.shell,false);
      assert.equal(options.cwd,created);
      spawnCount++;
      // On Windows the PC tests use the exact approved Node binary.
      // On non-Windows only the test's executable is substituted.
      if(process.platform==='win32') {
        assert.equal(path.resolve(process.execPath).toLowerCase(),path.resolve(NODE).toLowerCase());
      }
      return spawn(process.platform==='win32'?NODE:process.execPath,argv,options);
    },
    createTemp(){created=fs.mkdtempSync(path.join(os.tmpdir(),'zg6568-host-child-'));return created;},
    cleanupTemp(dir){assert.equal(dir,created);fs.rmSync(dir,{recursive:true,force:true});cleanupCount++;},
    env:process.env
  });
  assert.equal(spawnCount,1);
  assert.equal(result.status,'COMPLETED');
  assert.equal(result.exitCode,0);
  assert.equal(result.terminationVerified,true);
  assert.deepEqual(JSON.parse(result.stdout),{status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'});
  assert.equal(cleanupCount,1);
  assert.equal(fs.existsSync(created),false);
});

test('SDK emits bounded stage callbacks around gateway and inference boundaries',async()=>{
 const input=fixture(),f=fakeAgent(input),stages=[];
 const out=await evaluateDevelopmentInput(input,{...f.dependencies,onStage:stage=>stages.push(stage)});
 assert.equal(out.status,'ADAPTER_PROPOSAL_VALID');
 for(const required of ['SDK_INPUT_VALIDATION_STARTED','SDK_PACKAGE_LOAD_STARTED','SDK_PACKAGE_LOAD_COMPLETED','SDK_GATEWAY_CREATE_STARTED','SDK_GATEWAY_CREATE_COMPLETED','SDK_MODEL_BINDING_COMPLETED','SDK_AGENT_CONSTRUCTION_COMPLETED','SDK_AGENT_RUN_STARTED','SDK_AGENT_RUN_COMPLETED','SDK_RESULT_DECODED'])assert.ok(stages.includes(required),required);
});

// #7080: text-only split responses retain exact prompt/output binding.
test('SDK split assistant text accepted',async()=>{const input=fixture();const f=fakeAgent(input,r=>{const t=r.outputText;const n=Math.floor(t.length/2);r.messages.splice(1,1,{role:'assistant',content:[{type:'text',text:t.slice(0,n)}]},{role:'assistant',content:[{type:'text',text:t.slice(n)}]});return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).status,'ADAPTER_PROPOSAL_VALID');});
test('SDK unknown role rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>{r.messages.push({role:'tool',content:[{type:'text',text:'x'}]});return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'SDK_TRANSCRIPT_INVALID');});
test('SDK prompt mismatch rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>{r.messages[0].content[0].text+='x';return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'SDK_TRANSCRIPT_MISMATCH');});
test('SDK final output mismatch rejected',async()=>{const input=fixture();const f=fakeAgent(input,r=>{r.messages[1].content[0].text+='x';return r;});assert.equal((await evaluateDevelopmentInput(input,f.dependencies)).code,'SDK_TRANSCRIPT_MISMATCH');});
