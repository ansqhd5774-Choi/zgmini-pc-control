import {mkdir,readFile,open,link,unlink,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
// Requires a trusted persistent POSIX filesystem shared by all callers.
// Hosted runner ephemeral storage alone is not sufficient.
export function createCheckpointStore(root){
 const directory=key=>join(root,createHash('sha256').update(key).digest('hex'));
 async function read(key){
  const dir=directory(key);
  let files;try{files=await readdir(dir);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  const revisions=files.filter(x=>/^r-[0-9]+\.json$/.test(x)).map(x=>Number(x.slice(2,-5))).sort((a,b)=>a-b);
  if(!revisions.length)return null;
  if(revisions.some((v,i)=>v!==i))throw Error('CHECKPOINT_HISTORY_GAP');
  const revision=revisions.at(-1);
  const row=JSON.parse(await readFile(join(dir,'r-'+revision+'.json'),'utf8'));
  if(row.revision!==revision||!row.checkpoint||!Array.isArray(row.checkpoint.seen))throw Error('CHECKPOINT_CORRUPT');
  return row;
 }
 async function compareAndSwap(key,expected,row){
  if(!Number.isSafeInteger(expected)||expected< -1||row.revision!==expected+1)throw Error('INVALID_REVISION');
  const dir=directory(key);await mkdir(dir,{recursive:true,mode:0o700});
  const current=await read(key);
  if((current?.revision??-1)!==expected)return false;
  const tmp=join(dir,'.tmp-'+randomUUID());
  try{
   const fd=await open(tmp,'wx',0o600);
   try{await fd.writeFile(JSON.stringify(row));await fd.sync();}finally{await fd.close();}
   try{await link(tmp,join(dir,'r-'+row.revision+'.json'));}catch(e){if(e.code==='EEXIST')return false;throw e;}
   const d=await open(dir,'r');try{await d.sync();}finally{await d.close();}
   return true;
  }finally{await unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 }
 return {read,compareAndSwap};
}
