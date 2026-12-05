// #5900: reuse the Writer B config source transition as the sole active selector.
// Caller must own the existing authenticated Writer B install claim and verify
// the exact source/manifest and live runtime bindings. This is a cooperative CAS,
// not a lock against arbitrary out-of-contract writers. No scheduling/activation here.
import fs from 'node:fs';
const stop=code=>{throw Object.assign(Error(code),{code});};
const need=(ok,code)=>{if(!ok)stop(code);};
export function replaceConfigOnly(raw,from,to){
 const text=raw.toString('utf8');
 const matches=[...text.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
 need(matches.length===1&&matches[0][1]===from,'WRITER_B_CONFIG_CAS_STOP');
 const swapped=text.slice(0,matches[0].index)+matches[0][0].replace(from,to)+
  text.slice(matches[0].index+matches[0][0].length);
 const oldJson=JSON.parse(text),newJson=JSON.parse(swapped);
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
 atomicBytes(file,bytes,id);
 return {changed:true};
}

// Versioned transition candidate: the existing protected install ledger must
// identify the current activation, including rollback, by a unique receipt.
// Caller holds the existing Writer mutex across verification, config CAS and
// durable outcome reconciliation. A byte-only CAS cannot detect ABA.
export function compareAndSwapVersionedWriterConfigSource({file,expected,from,to,id,expectedActivation,readVerifiedActivation}){
 const valid=v=>v&&/^[a-f0-9]{40}$/.test(v.source??'')&&/^[a-f0-9]{64}$/.test(v.receiptSha256??'');
 need(valid(expectedActivation)&&expectedActivation.source===from&&typeof readVerifiedActivation==='function','WRITER_RELEASE_ACTIVATION_UNVERIFIED');
 const current=readVerifiedActivation();
 need(valid(current)&&current.source===from&&current.receiptSha256===expectedActivation.receiptSha256,'WRITER_RELEASE_ACTIVATION_DRIFT_STOP');
 return compareAndSwapWriterConfigSource(file,expected,from,to,id);
}
