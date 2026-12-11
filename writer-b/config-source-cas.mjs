// #5900: reuse the Writer B config source transition as the sole active selector.
// Caller must own the existing authenticated Writer B install claim and verify
// the exact source/manifest and live runtime bindings. This is a cooperative CAS,
// not a lock against arbitrary out-of-contract writers. No scheduling/activation here.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const stop=code=>{throw Object.assign(Error(code),{code});};
const need=(ok,code)=>{if(!ok)stop(code);};
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function replaceConfigOnly(raw,from,to){
 const text=raw.toString('utf8');
 need(Buffer.from(text,'utf8').equals(raw)&&sha(from)&&sha(to),'WRITER_B_CONFIG_CAS_STOP');
 const oldJson=JSON.parse(text);
 need(oldJson!==null&&typeof oldJson==='object'&&!Array.isArray(oldJson)&&oldJson.source===from,'WRITER_B_CONFIG_CAS_STOP');
 // JSON has already been parsed. Tokenize strings and structural delimiters
 // to locate exactly one root property, not a nested selector or string text.
 const tokens=[...text.matchAll(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]/g)];
 let depth=0;const matches=[];
 for(let i=0;i<tokens.length;i++){
  const token=tokens[i][0];
  if(token==='{'||token==='['){depth++;continue;}
  if(token==='}'||token===']'){depth--;continue;}
  if(depth===1&&token.startsWith('"')&&tokens[i+1]?.[0]===':'&&JSON.parse(token)==='source'){
   const value=tokens[i+2];
   need(value?.[0]===JSON.stringify(from)&&/^\s*$/.test(text.slice(tokens[i+1].index+1,value.index)),'WRITER_B_CONFIG_CAS_STOP');
   matches.push(value);
  }
 }
 need(matches.length===1,'WRITER_B_CONFIG_CAS_STOP');
 const value=matches[0];
 const swapped=text.slice(0,value.index)+JSON.stringify(to)+text.slice(value.index+value[0].length);
 const newJson=JSON.parse(swapped);
 need(JSON.stringify({...oldJson,source:to})===JSON.stringify(newJson),
  'WRITER_B_CONFIG_ONLY_SOURCE_STOP');
 return Buffer.from(swapped,'utf8');
}
export function atomicBytes(file,bytes,id){
 const tmp=`${file}.writer-b-${id}.tmp`;
 need(!fs.existsSync(tmp),'WRITER_B_TEMP_COLLISION_STOP');
 // Flush replacement bytes before the existing same-directory rename.
 // Windows crash durability of the directory entry still needs live validation.
 const fd=fs.openSync(tmp,'wx');
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 try{fs.renameSync(tmp,file);}catch{stop('WRITER_B_CONFIG_ATOMIC_RENAME_STOP');}
 need(fs.readFileSync(file).equals(bytes),'WRITER_B_CONFIG_ATOMIC_READBACK_STOP');
}
export function compareAndSwapWriterConfigSource(file,expected,from,to,id){
 need(Buffer.isBuffer(expected)&&fs.readFileSync(file).equals(expected),
  'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
 const bytes=replaceConfigOnly(expected,from,to);
 if(bytes.equals(expected))return {changed:false};
 // An explicitly bootstrapped versioned config requires both fields to move.
 // Existing legacy configs and their installation/rollback contract stay intact.
 need(!Object.hasOwn(JSON.parse(expected.toString('utf8')),'sourceActivation'),
  'WRITER_RELEASE_VERSIONED_TRANSITION_REQUIRED');
 atomicBytes(file,bytes,id);
 return {changed:true};
}

// Versioned-only candidate. Bootstrap of sourceActivation, and adaptation of
// every existing source writer/rollback that can change this config, need an
// exact approved effect before use. The field is generation metadata, not a
// second selector or an independent authorization. It is paired with source
// in ONE file replacement. The existing Writer mutex must cover the entire
// transition and reconciliation. No automatic retries or legacy fallback.
export function compareAndSwapVersionedWriterConfigSource({file,expected,from,to,id,manifestSha256,expectedActivation,readVerifiedActivation,recordActivationIntent}){
 const valid=v=>v&&sha(v.source)&&digest(v.receiptSha256);
 need(sha(from)&&sha(to)&&valid(expectedActivation)&&expectedActivation.source===from&&typeof readVerifiedActivation==='function','WRITER_RELEASE_ACTIVATION_UNVERIFIED');
 const current=readVerifiedActivation();
 need(valid(current)&&current.source===from&&current.receiptSha256===expectedActivation.receiptSha256,'WRITER_RELEASE_ACTIVATION_DRIFT_STOP');
 need(Buffer.isBuffer(expected)&&fs.readFileSync(file).equals(expected),'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
 const planned=buildVersionedConfigTransition({expected,from,to,id,manifestSha256,previousReceiptSha256:current.receiptSha256});
 if(!planned.changed)return {changed:false};
 need(typeof recordActivationIntent==='function','WRITER_RELEASE_ACTIVATION_INTENT_REQUIRED');
 const {bytes,intent,receiptSha256}=planned;
 // Trusted existing request journal must persist and read back this intent
 // before returning its hash. Failure never authorizes a retry or a write.
 const recorded=recordActivationIntent({...intent,receiptSha256,configAfterSha256:hash(bytes)});
 need(recorded===receiptSha256,'WRITER_RELEASE_ACTIVATION_INTENT_UNVERIFIED');
 const rechecked=readVerifiedActivation();
 need(valid(rechecked)&&rechecked.source===from&&rechecked.receiptSha256===current.receiptSha256,'WRITER_RELEASE_ACTIVATION_DRIFT_STOP');
 need(fs.readFileSync(file).equals(expected),'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
 atomicBytes(file,bytes,id);
 return {changed:true,source:to,receiptSha256};
}

// Exact, read-only reconstruction also used by successor recovery.
export function buildVersionedConfigTransition({expected,from,to,id,manifestSha256,previousReceiptSha256}){
 need(Buffer.isBuffer(expected)&&sha(from)&&sha(to)&&digest(previousReceiptSha256),'WRITER_RELEASE_ACTIVATION_UNVERIFIED');
 const old=JSON.parse(expected.toString('utf8'));
 const matches=[...expected.toString('utf8').matchAll(/"sourceActivation"\s*:\s*"([a-f0-9]{64})"/g)];
 need(old.source===from&&old.sourceActivation===previousReceiptSha256&&matches.length===1&&matches[0][1]===previousReceiptSha256,'WRITER_RELEASE_ACTIVATION_CONFIG_MISMATCH');
 const sourceBytes=replaceConfigOnly(expected,from,to);
 if(sourceBytes.equals(expected))return {changed:false};
 need(typeof id==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/i.test(id)&&digest(manifestSha256),'WRITER_RELEASE_ACTIVATION_INTENT_REQUIRED');
 const intent={schema:'ZGMINI_WRITER_RELEASE_ACTIVATION_V1',requestId:id,manifestSha256,previousReceiptSha256:previousReceiptSha256,from,to,configBeforeSha256:hash(expected)};
 const receiptSha256=hash(Buffer.from(JSON.stringify(intent)+'\n','utf8'));
 const text=sourceBytes.toString('utf8');
 const m=[...text.matchAll(/"sourceActivation"\s*:\s*"([a-f0-9]{64})"/g)][0];
 const bytes=Buffer.from(text.slice(0,m.index)+m[0].replace(previousReceiptSha256,receiptSha256)+text.slice(m.index+m[0].length),'utf8');
 need(JSON.stringify({...old,source:to,sourceActivation:receiptSha256})===JSON.stringify(JSON.parse(bytes.toString('utf8'))),'WRITER_RELEASE_ACTIVATION_CONFIG_MISMATCH');
 return {changed:true,bytes,intent,receiptSha256};
}

// First version registration must preserve the current approved source and
// every unrelated config byte. No legacy fallback or new lock is introduced.
// This reconstruction is not an activation authority; the existing authenticated
// Writer install must bind the exact initial release and bootstrap effect.
export function buildVersionedConfigBootstrap({expected,source,id,manifestSha256,closureSha256}={}){
 need(Buffer.isBuffer(expected)&&expected.length>0&&expected.length<=65536&&sha(source)&&digest(manifestSha256)&&digest(closureSha256)&&typeof id==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/i.test(id),'WRITER_RELEASE_BOOTSTRAP_SCOPE_STOP');
 const text=expected.toString('utf8');
 need(Buffer.from(text,'utf8').equals(expected),'WRITER_RELEASE_BOOTSTRAP_ENCODING_STOP');
 const old=JSON.parse(text);
 need(old!==null&&typeof old==='object'&&!Array.isArray(old)&&old.source===source&&!Object.hasOwn(old,'sourceActivation')&&old.enabled===true&&old.collectionTarget==='pc','WRITER_RELEASE_BOOTSTRAP_CONFIG_STOP');
 // Reuse the original source uniqueness check without changing any byte.
 need(replaceConfigOnly(expected,source,source).equals(expected),'WRITER_RELEASE_BOOTSTRAP_CONFIG_STOP');
 const intent={schema:'ZGMINI_WRITER_RELEASE_BOOTSTRAP_V1',requestId:id,manifestSha256,source,closureSha256,configBeforeSha256:hash(expected)};
 const receiptSha256=hash(Buffer.from(JSON.stringify(intent)+'\n','utf8'));
 const m=/\}(\s*)$/.exec(text);
 need(m!==null,'WRITER_RELEASE_BOOTSTRAP_CONFIG_STOP');
 // Insert at the final top-level closing brace, preserving all existing
 // bytes, including CRLF, whitespace, string values and trailing newline.
 const bytes=Buffer.from(text.slice(0,m.index)+',"sourceActivation":"'+receiptSha256+'"'+text.slice(m.index),'utf8');
 need(JSON.stringify({...old,sourceActivation:receiptSha256})===JSON.stringify(JSON.parse(bytes.toString('utf8'))),'WRITER_RELEASE_BOOTSTRAP_CONFIG_STOP');
 return {bytes,intent,receiptSha256};
}

// Only called under the existing protected Writer claim by an authenticated
// bootstrap receiver after verified Launcher/Task/initial release preparation.
// Persist the exact intent before the single config CAS, recheck scope and
// live bytes; an uncertain outcome is reconciled, never automatically replayed.
export function compareAndSwapWriterConfigBootstrap({file,expected,source,id,manifestSha256,closureSha256,readVerifiedBootstrap,recordBootstrapIntent}={}){
 need(typeof readVerifiedBootstrap==='function'&&typeof recordBootstrapIntent==='function','WRITER_RELEASE_BOOTSTRAP_AUTHORITY_REQUIRED');
 const scope={requestId:id,source,manifestSha256,closureSha256,configBeforeSha256:Buffer.isBuffer(expected)?hash(expected):null};
 const verified=()=>{const v=readVerifiedBootstrap();return v?.authorizedNow===true&&v?.scopeVerified===true&&Object.entries(scope).every(([k,x])=>v[k]===x);};
 need(verified(),'WRITER_RELEASE_BOOTSTRAP_AUTHORITY_UNVERIFIED');
 need(Buffer.isBuffer(expected)&&fs.readFileSync(file).equals(expected),'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
 const {bytes,intent,receiptSha256}=buildVersionedConfigBootstrap({expected,source,id,manifestSha256,closureSha256});
 need(recordBootstrapIntent({...intent,receiptSha256,configAfterSha256:hash(bytes)})===receiptSha256,'WRITER_RELEASE_BOOTSTRAP_INTENT_UNVERIFIED');
 need(verified(),'WRITER_RELEASE_BOOTSTRAP_AUTHORITY_UNVERIFIED');
 need(fs.readFileSync(file).equals(expected),'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
 atomicBytes(file,bytes,id);
 return {changed:true,source,receiptSha256};
}
