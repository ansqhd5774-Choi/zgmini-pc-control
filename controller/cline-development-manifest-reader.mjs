import {createHash} from 'node:crypto';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const API='https://api.github.com/repos/'+REPO+'/contents/';
const MAX_MANIFEST=65536;
const MAX_RESPONSE=131072;
const TIMEOUT_MS=10000;

function need(ok,code){
 if(!ok)throw Object.assign(Error(code),{code});
}

export function createDevelopmentManifestReader({
 token,fetchImpl=fetch
}={}){
 need(
  typeof token==='string'&&token.length>=20,
  'DEV_MANIFEST_AUTH_UNAVAILABLE'
 );

 let used=false;

 return async function readManifest(query){
  need(
   query?.repository===REPO&&
   typeof query.path==='string'&&
   /^approvals\/cline-development\/[a-z0-9][a-z0-9-]{7,79}\.json$/.test(query.path)&&
   typeof query.ref==='string'&&
   /^[a-f0-9]{40}$/.test(query.ref),
   'DEV_MANIFEST_QUERY_DENIED'
  );

  need(!used,'DEV_MANIFEST_READ_ALREADY_USED');
  used=true;

  const segments=query.path.split('/')
   .map(encodeURIComponent).join('/');

  const url=API+segments+'?ref='+query.ref;

  let response;

  try{
   response=await fetchImpl(url,{
    method:'GET',
    redirect:'error',
    headers:{
     Authorization:'Bearer '+token,
     Accept:'application/vnd.github+json',
     'User-Agent':'zgmini-cline-manifest-reader-v1',
     'X-GitHub-Api-Version':'2022-11-28'
    },
    signal:AbortSignal.timeout(TIMEOUT_MS)
   });
  }catch{
   need(false,'DEV_MANIFEST_HTTP_FAILED');
  }

  if(response.status===401||response.status===403){
   need(false,'DEV_MANIFEST_ACCESS_DENIED');
  }

  if(response.status===404){
   need(false,'DEV_MANIFEST_NOT_FOUND');
  }

  need(response.ok,'DEV_MANIFEST_HTTP_STATUS');
  need(response.body,'DEV_MANIFEST_RESPONSE_MISSING');

  const reader=response.body.getReader();
  const chunks=[];
  let size=0;

  try{
   while(true){
    const {done,value}=await reader.read();
    if(done)break;

    size+=value.byteLength;

    need(size<=MAX_RESPONSE,
     'DEV_MANIFEST_RESPONSE_LIMIT');

    chunks.push(Buffer.from(value));
   }
  }catch(error){
   try{await reader.cancel();}catch{}

   need(
    error?.code==='DEV_MANIFEST_RESPONSE_LIMIT',
    'DEV_MANIFEST_BODY_READ_FAILED'
   );

   throw error;
  }finally{
   reader.releaseLock();
  }

  let data;

  try{
   data=JSON.parse(
    new TextDecoder('utf-8',{fatal:true})
     .decode(Buffer.concat(chunks))
   );
  }catch{
   need(false,'DEV_MANIFEST_RESPONSE_INVALID');
  }

  need(
   data?.type==='file'&&
   data.path===query.path&&
   data.encoding==='base64'&&
   typeof data.sha==='string'&&
   /^[a-f0-9]{40}$/.test(data.sha)&&
   typeof data.content==='string'&&
   Number.isSafeInteger(data.size)&&
   data.size>0&&data.size<=MAX_MANIFEST,
   'DEV_MANIFEST_FILE_INVALID'
  );

  const encoded=data.content.replace(/\s/g,'');

  need(
   encoded.length<=Math.ceil(MAX_MANIFEST/3)*4,
   'DEV_MANIFEST_ENCODING_LIMIT'
  );

  const bytes=Buffer.from(encoded,'base64');

  need(
   bytes.toString('base64')===encoded&&
   bytes.length===data.size,
   'DEV_MANIFEST_ENCODING_INVALID'
  );

  const blob=createHash('sha1')
   .update(`blob ${bytes.length}\0`)
   .update(bytes).digest('hex');

  need(blob===data.sha,
   'DEV_MANIFEST_BLOB_MISMATCH');

  return bytes;
 };
}