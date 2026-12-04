// Exact approved overlay in an ISOLATED Git object/index store. Never stages
// or writes files in the live Writer checkout; adapted from r17-b-git-stage.
import {sha256,isScopedWriterPath} from './contract.mjs';

const stop=code=>{throw Object.assign(new Error(code),{code});};
const need=(ok,code)=>{if(!ok)stop(code);};
const SHA40=/^[a-f0-9]{40}$/i;
const REQUEST_REF=/^refs\/heads\/writer-b\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const GIT_COMMIT_ENV=Object.freeze({
 GIT_AUTHOR_NAME:'ZGMINI Approved Writer B',
 GIT_AUTHOR_EMAIL:'writer-b@localhost',
 GIT_COMMITTER_NAME:'ZGMINI Approved Writer B',
 GIT_COMMITTER_EMAIL:'writer-b@localhost',
 GIT_AUTHOR_DATE:'2026-11-07T00:00:00Z',
 GIT_COMMITTER_DATE:'2026-11-07T00:00:00Z',
});

// The base tree is immutable. Inspect all exact approved paths with one Git
// process rather than one process per file while the shared lock is held.
export function verifyOverlayBaseModes({source,base,manifestFiles,runRaw}){
 const code='WRITER_B_GIT_MODE_PREIMAGE_STOP';
 need(typeof source==='string'&&SHA40.test(base??'')&&
  Array.isArray(manifestFiles)&&manifestFiles.length>=1&&manifestFiles.length<=32&&
  manifestFiles.every(f=>isScopedWriterPath(f?.path)&&['M','A'].includes(f.change))&&
  new Set(manifestFiles.map(f=>f.path.toLowerCase())).size===manifestFiles.length&&
  typeof runRaw==='function',code);
 const raw=runRaw(source,['ls-tree','-z',base,'--',...manifestFiles.map(f=>f.path)]);
 need(Buffer.isBuffer(raw),code);
 const text=raw.toString('utf8');
 need(Buffer.from(text,'utf8').equals(raw)&&(text===''||text.endsWith('\0')),code);
 const entries=new Map(),approved=new Set(manifestFiles.map(f=>f.path));
 for(const line of text.split('\0').slice(0,-1)){
  const row=/^([0-9]{6}) (blob|tree|commit) ([a-f0-9]{40})\t(.+)$/.exec(line);
  need(row&&approved.has(row[4])&&!entries.has(row[4]),code);
  entries.set(row[4],row);
 }
 for(const file of manifestFiles){
  const row=entries.get(file.path);
  need(file.change==='M'?row?.[1]==='100644'&&row?.[2]==='blob':!row,code);
 }
}

// One live read at the existing final filter gate, never a cached result.
export function verifyOverlayFilters({source,manifestFiles,runRaw}){
 const code='WRITER_B_GIT_FILTER_ATTR_STOP';
 need(typeof source==='string'&&Array.isArray(manifestFiles)&&
  manifestFiles.length>=1&&manifestFiles.length<=32&&
  manifestFiles.every(f=>isScopedWriterPath(f?.path))&&
  new Set(manifestFiles.map(f=>f.path.toLowerCase())).size===manifestFiles.length&&
  typeof runRaw==='function',code);
 const paths=manifestFiles.map(f=>f.path);
 const raw=runRaw(source,['check-attr','-z','filter','--',...paths]);
 need(Buffer.isBuffer(raw),code);
 const text=raw.toString('utf8');
 need(Buffer.from(text,'utf8').equals(raw)&&text.endsWith('\0'),code);
 const parts=text.split('\0');parts.pop();
 need(parts.length===paths.length*3,code);
 for(let i=0;i<paths.length;i++)
  need(parts[i*3]===paths[i]&&parts[i*3+1]==='filter'&&
   ['unspecified','unset'].includes(parts[i*3+2]),code);
}

export function commitApprovedWriterBOverlay({stage,base,manifestFiles,overlay,
 requestRef,run,runRaw}){
 need(typeof stage==='string'&&SHA40.test(base??'')&&
   REQUEST_REF.test(requestRef??'')&&Array.isArray(manifestFiles)&&
   manifestFiles.length>=1&&manifestFiles.length<=32&&
   overlay instanceof Map&&overlay.size===manifestFiles.length&&
   typeof run==='function'&&typeof runRaw==='function',
   'WRITER_B_STAGE_CONTRACT_STOP');
 const listed=new Map(manifestFiles.map(file=>[file.path,file]));
 need(listed.size===manifestFiles.length,'WRITER_B_STAGE_DUPLICATE_STOP');
 need(manifestFiles.every(f=>isScopedWriterPath(f.path))&&
  new Set(manifestFiles.map(f=>f.path.toLowerCase())).size===manifestFiles.length,
  'WRITER_B_STAGE_CONTRACT_STOP');
 const indexRecords=[];
 for(const [file,bytes] of overlay){
  const expected=listed.get(file);
  need(expected&&Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=2_000_000&&
   sha256(bytes)===expected.afterSha256,'WRITER_B_STAGE_OVERLAY_HASH_STOP');
  const blob=runRaw(stage,['hash-object','-w','--stdin'],{stdin:bytes})
    .toString('utf8').trim();
  need(SHA40.test(blob),'WRITER_B_STAGE_BLOB_STOP');
  indexRecords.push('100644 '+blob+'\t'+file+'\0');
 }
 // One index transaction; the subsequent exact diff, file-byte readbacks
 // and ref verification remain unchanged.
 runRaw(stage,['update-index','-z','--index-info'],{
  stdin:Buffer.from(indexRecords.join(''),'utf8')
 });
 const tree=run(stage,'write-tree');
 need(SHA40.test(tree),'WRITER_B_STAGE_TREE_STOP');
 const sha=runRaw(stage,['commit-tree',tree,'-p',base],{
  stdin:Buffer.from('Approved Writer B exact manifest file overlay\n','utf8'),
  env:GIT_COMMIT_ENV,
 }).toString('utf8').trim();
 need(SHA40.test(sha)&&sha!==base,'WRITER_B_STAGE_COMMIT_STOP');
 const diff=run(stage,'diff-tree','--no-commit-id','--name-status','-r',base,sha)
   .split(/\r?\n/).filter(Boolean).map(line=>{
    const [change,file]=line.split('\t');return {change,path:file};
   });
 need(diff.length===manifestFiles.length&&manifestFiles.every(file=>
  diff.filter(d=>d.path===file.path&&d.change===file.change).length===1),
  'WRITER_B_STAGE_DIFF_STOP');
 for(const file of manifestFiles)
  need(sha256(runRaw(stage,['show',`${sha}:${file.path}`]))===file.afterSha256,
   'WRITER_B_STAGE_READBACK_STOP');
 run(stage,'update-ref',requestRef,sha);
 need(run(stage,'rev-parse','--verify',requestRef)===sha&&
  runRaw(stage,['cat-file','-t',requestRef]).toString('utf8').trim()==='commit',
  'WRITER_B_STAGE_REF_READBACK_STOP');
 return {sha,parent:base,changedPaths:manifestFiles.map(x=>x.path),
  sha256:Object.fromEntries(manifestFiles.map(x=>[x.path,x.afterSha256])),
  clean:true,sourceRef:requestRef};
}
