import {createHash} from 'node:crypto';
// Adapter is advisory only. Use a dedicated approved state repository/ref,
// never the operational source branch. Caller supplies authenticated ports.
export function createGithubCheckpointStore({get,put,repository,ref}){
 if(typeof get!=='function'||typeof put!=='function'||typeof repository!=='string'||!repository||typeof ref!=='string'||!ref||ref==='main'||ref==='master')throw Error('INVALID_STATE_PORT');
 const path=key=>'checkpoints/'+createHash('sha256').update(key).digest('hex')+'.json';
 async function load(key){
  const response=await get({repository,ref,path:path(key)});
  if(response.status===404)return null;
  if(response.status!==200||!/^[a-f0-9]{40}$/.test(response.sha??'')||typeof response.content!=='string')throw Error('STATE_READ_UNVERIFIED');
  const bytes=Buffer.from(response.content,'base64');
  if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==response.sha)throw Error('STATE_BLOB_MISMATCH');
  const row=JSON.parse(bytes.toString('utf8'));
  if(!Number.isSafeInteger(row.revision)||row.revision<0||!Array.isArray(row.checkpoint?.seen))throw Error('STATE_CORRUPT');
  return {row,sha:response.sha};
 }
 return {
  async read(key){return (await load(key))?.row??null;},
  async compareAndSwap(key,expected,row){
   if(!Number.isSafeInteger(expected)||expected< -1||row.revision!==expected+1)throw Error('INVALID_REVISION');
   const current=await load(key);
   if((current?.row.revision??-1)!==expected)return false;
   const response=await put({repository,ref,path:path(key),...(current?{sha:current.sha}:{}),content:Buffer.from(JSON.stringify(row)).toString('base64')});
   if(response.status===409||response.status===422)return false;
   if(response.status!==200&&response.status!==201)throw Error('STATE_WRITE_UNVERIFIED');
   const verified=await load(key);
   if(!verified||JSON.stringify(verified.row)!==JSON.stringify(row))throw Error('STATE_WRITE_RECONCILE_REQUIRED');
   return true;
  }
 };
}
