// Proposal-only child invoked by the trusted Controller.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPinnedSdk } from './cline-development-sdk-integrity.mjs';

const INPUT_LIMIT = 512 * 1024;
const OUTPUT_LIMIT = 1024 * 1024;
const rejected = code => ({status:'REJECTED',code});
const failed = code => ({status:'FAILED',code});
const exact = (value, fields) => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === fields.length && fields.every(k=>Object.hasOwn(value,k));

export async function readDevelopmentInput(stream) {
  const chunks=[];
  let size=0;
  try {
    for await (const item of stream) {
      const chunk=Buffer.isBuffer(item)?item:Buffer.from(item);
      size+=chunk.length;
      if(size>INPUT_LIMIT) return rejected('INPUT_LIMIT');
      chunks.push(chunk);
    }
  } catch { return failed('INPUT_READ_FAILED'); }
  try {
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    return {status:'READY',input:JSON.parse(text)};
  } catch { return rejected('INVALID_INPUT_JSON'); }
}

// The second argument is callable test code, never deserialized input.
// Real provider execution is not enabled by this module yet.
export async function evaluateDevelopmentInput(input, testDependencies) {
  if (!exact(input,['request','spec','originals'])) return rejected('INVALID_INPUT_ENVELOPE');
  let sdk;
  try { sdk=await loadPinnedSdk(); }
  catch { return failed('SDK_IMPORT_FAILED'); }
  if (sdk.status!=='PASS') return sdk;
  try {
    const ready=sdk.prepare(input);
    if (ready.status!=='ADAPTER_READY') return ready;
    if (!testDependencies || typeof testDependencies.loadAgent!=='function') {
      return {status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'};
    }
    return await sdk.run(input,{loadAgent:testDependencies.loadAgent,now:testDependencies.now??Date.now});
  } catch { return failed('SDK_EVALUATION_FAILED'); }
}

/**
 * Internal execution primitive for the trusted Controller.
 * The caller establishes approval before invoking this function.
 * This is not an independent OS security boundary.
 */
export async function executeControllerApprovedInput(input) {
  if (!exact(input,['request','spec','originals'])) {
    return rejected('INVALID_INPUT_ENVELOPE');
  }

  try {
    const sdk=await loadPinnedSdk();

    if(sdk.status!=='PASS') return sdk;

    const snapshot=structuredClone(input);
    const ready=sdk.prepare(snapshot);

    if(ready.status!=='ADAPTER_READY') return ready;

    return await sdk.run(snapshot);
  } catch {
    return failed('SDK_EVALUATION_FAILED');
  }
}

export async function runChild(stream,controllerApproved=false) {
  const parsed=await readDevelopmentInput(stream);
  if(parsed.status!=='READY') return parsed;
  return controllerApproved
    ? executeControllerApprovedInput(parsed.input)
    : evaluateDevelopmentInput(parsed.input);
}

if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url) {
  let result;
  try {
    const args=process.argv.slice(2);
    if(args.length===0){
      result=await runChild(process.stdin);
    }else if(args.length===1 &&
             args[0]==='--controller-approved'){
      result=await runChild(process.stdin,true);
    }else{
      result=rejected('INVALID_CHILD_ARGUMENTS');
    }
  }
  catch { result=failed('CHILD_FAILED'); }
  let text=JSON.stringify(result);
  if(Buffer.byteLength(text,'utf8')+1>OUTPUT_LIMIT) text=JSON.stringify(failed('OUTPUT_LIMIT'));
  process.stdout.write(text+'\n');
}
