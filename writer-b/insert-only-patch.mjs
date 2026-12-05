// Pure, deterministic insertion overlay for an approved local Writer preimage.
// This module never reads or writes PC files. The caller verifies exact
// before/after SHA-256 and pins the complete insertion list in the manifest.
import {TextDecoder} from 'node:util';
import {createHash} from 'node:crypto';

const stop=code=>{throw Object.assign(new Error(code),{code});};
const need=(ok,code)=>{if(!ok)stop(code);};
const sha256=x=>createHash('sha256').update(x).digest('hex');
// Fixed selectors for PC Core only. They match syntax, never arbitrary values,
// and still require the exact 64-hex PC preimage + approved after SHA at B.
const SEC_CORE_PATH='scripts/pc-writer/collect-local.mjs';
const SEC_CORE_SELECTORS=Object.freeze({
 '@zgmini:sec-core:entry':/^\s*(?:export\s+)?(?:default\s+)?async\s+function\s+collectLocal\s*\(/,
 '@zgmini:sec-core:quota':/^\s*(?:const|let)\s+quota\s*=\s*createQuotaFetch\s*\(/
});
export function insertionAnchorIndices(lines,anchor,{filePath=null}={}){
 if(typeof anchor!=='string'||!Array.isArray(lines))
  stop('WRITER_B_INSERT_CONTRACT_STOP');
 if(anchor.startsWith('@zgmini:sec-core:')){
  need(Object.hasOwn(SEC_CORE_SELECTORS,anchor),'WRITER_B_INSERT_SELECTOR_UNKNOWN_STOP');
  need(filePath===SEC_CORE_PATH,'WRITER_B_INSERT_SELECTOR_TARGET_STOP');
  const pattern=SEC_CORE_SELECTORS[anchor];
  return lines.flatMap((line,index)=>pattern.test(line)?[index]:[]);
 }
 return lines.flatMap((line,index)=>line===anchor?[index]:[]);
}
const keys=(obj,list)=>obj!==null&&typeof obj==='object'&&
 !Array.isArray(obj)&&Object.keys(obj).length===list.length&&
 list.every(k=>Object.hasOwn(obj,k));

// Exact-line replacement is an explicit, narrowly scoped overlay effect.
// The older insertion-only preview contract continues to reject it.
const EXACT_REPLACE_PATHS=new Set(['scripts/pc-writer/local-cycle.mjs','scripts/pc-writer/run-local.mjs']);
export function validateInsertions(insertions,{filePath=null}={}){
 need(Array.isArray(insertions)&&insertions.length>=1&&insertions.length<=16,
  'WRITER_B_INSERT_COUNT_STOP');
 let total=0;
 const seen=new Set();
 for(const op of insertions){
  need(keys(op,['anchor','position','text'])&&
   (['before','after'].includes(op.position)||
    op.position==='replace-exact'&&EXACT_REPLACE_PATHS.has(filePath))&&
   typeof op.anchor==='string'&&op.anchor.length>=8&&op.anchor.length<=500&&
   !/[\r\n\0]/.test(op.anchor)&&
   typeof op.text==='string'&&op.text.length>=2&&op.text.length<=4096&&
   op.text.endsWith('\n')&&!op.text.includes('\r')&&!op.text.includes('\0'),
   'WRITER_B_INSERT_CONTRACT_STOP');
  if(op.position==='replace-exact'){
   need(!op.anchor.startsWith('@zgmini:')&&op.text.slice(0,-1)!==op.anchor,'WRITER_B_EXACT_REPLACE_CONTRACT_STOP');
  }
  if(op.anchor.startsWith('@zgmini:sec-core:'))
   need(Object.hasOwn(SEC_CORE_SELECTORS,op.anchor),'WRITER_B_INSERT_SELECTOR_UNKNOWN_STOP');
  total+=Buffer.byteLength(op.anchor)+Buffer.byteLength(op.text);
  need(total<=12000,'WRITER_B_INSERT_BYTES_STOP');
  need(!seen.has(op.anchor),'WRITER_B_INSERT_DUPLICATE_ANCHOR_STOP');
  seen.add(op.anchor);
 }
 return insertions;
}

export function applyApprovedInsertions(original,insertions,{filePath=null}={}){
 need(Buffer.isBuffer(original)&&original.length>=1&&original.length<=2_000_000,
  'WRITER_B_INSERT_PREIMAGE_BYTES_STOP');
 validateInsertions(insertions,{filePath});
 let source;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(original);}
 catch{stop('WRITER_B_INSERT_PREIMAGE_UTF8_STOP');}
 need(!source.includes('\0'),'WRITER_B_INSERT_PREIMAGE_UTF8_STOP');
 const crlf=source.includes('\r\n');
 need(!crlf||!source.replaceAll('\r\n','').includes('\r'),
  'WRITER_B_INSERT_MIXED_NEWLINE_STOP');
 need(crlf||!source.includes('\r'),'WRITER_B_INSERT_MIXED_NEWLINE_STOP');
 const newline=crlf?'\r\n':'\n';
 const lines=source.split(newline);
 const prepared=[];
 const positions=new Set();
 for(const op of insertions){
  const matches=insertionAnchorIndices(lines,op.anchor,{filePath});
  need(matches.length===1,'WRITER_B_INSERT_ANCHOR_MATCH_STOP');
  const index=matches[0];
  // Windows PC source may legitimately omit its terminal newline. Inserting
  // after its final unterminated line would change that original line, so
  // reject only that placement rather than blocking the whole source.
  need(source.endsWith(newline)||op.position!=='after'||index<lines.length-1,
   'WRITER_B_INSERT_UNTERMINATED_EOF_APPEND_STOP');
  need(!positions.has(index),'WRITER_B_INSERT_ANCHOR_OVERLAP_STOP');
  positions.add(index);
  prepared.push({anchorIndex:index,index:index+(op.position==='after'?1:0),
   remove:op.position==='replace-exact'?1:0,text:op.text.slice(0,-1).split('\n')});
 }
 // Splice from the bottom so original line offsets never drift.
 // Preserve legacy insertion-only ordering; mixed edits use original anchors.
 const replaced=prepared.some(op=>op.remove===1);
 prepared.sort((a,b)=>replaced?b.anchorIndex-a.anchorIndex:b.index-a.index);
 for(const op of prepared)lines.splice(op.index,op.remove,...op.text);
 const patched=Buffer.from(lines.join(newline),'utf8');
 need((replaced?!patched.equals(original):patched.length>original.length)&&patched.length>=1&&patched.length<=2_000_000,
  'WRITER_B_INSERT_RESULT_BYTES_STOP');
 return patched;
}

// Both the existing full-file mode and the approved insert-only mode pass
// through this narrow materialization function before staging any bytes.
export function materializeApprovedWriterFile(entry,candidate,pcOriginal=null){
 need(entry&&typeof entry==='object'&&Buffer.isBuffer(candidate),
  'WRITER_B_OVERLAY_FILE_CONTRACT_STOP');
 if(Object.hasOwn(entry,'insertions')){
  need(entry.change==='M'&&sha256(candidate)===entry.candidateSha256,
   'WRITER_B_INSERT_CANDIDATE_DRIFT_STOP');
  need(Buffer.isBuffer(pcOriginal)&&sha256(pcOriginal)===entry.beforeSha256,
   'WRITER_B_INSERT_PREIMAGE_DRIFT_STOP');
  const patched=applyApprovedInsertions(pcOriginal,entry.insertions,{filePath:entry.path});
  need(sha256(patched)===entry.afterSha256,
   'WRITER_B_INSERT_AFTER_SHA_STOP');
  return patched;
 }
 need(sha256(candidate)===entry.afterSha256,
  'WRITER_B_OVERLAY_CANDIDATE_DRIFT_STOP');
 return candidate;
}

// Preparation may derive an insert-only AFTER from the exact protected A
// original. The installer still receives a concrete, hash-bound manifest.
// This is never a fallback for an unpinned whole-file replacement.
export function materializePreparedWriterFile(entry,candidate,pcOriginal=null){
 if(entry?.afterSha256===null&&Object.hasOwn(entry,'insertions')){
  need(entry.change==='M'&&Buffer.isBuffer(pcOriginal)&&sha256(pcOriginal)===entry.beforeSha256,
   'WRITER_B_INSERT_PREIMAGE_DRIFT_STOP');
  const after=applyApprovedInsertions(pcOriginal,entry.insertions,{filePath:entry.path});
  return materializeApprovedWriterFile({...entry,afterSha256:sha256(after)},candidate,pcOriginal);
 }
 return materializeApprovedWriterFile(entry,candidate,pcOriginal);
}
