import {createHash} from 'node:crypto';
import {loadPinnedSdk} from './cline-development-sdk-integrity.mjs';

const REPO='ansqhd5774-Choi/zgmini';
const API='https://api.github.com/repos/'+REPO+'/';
const SHA=/^[0-9a-f]{40}$/;
const MAX_FILE=128*1024;
const MAX_TOTAL=256*1024;
const MAX_RESPONSE=4*1024*1024;

export const SOURCE_TOTAL_TIMEOUT_MS=60000;
const SOURCE_REQUEST_TIMEOUT_MS=10000;

function need(ok,code){
 if(!ok)throw Object.assign(Error(code),{code});
}

function validSha(value){
 return typeof value==='string'&&SHA.test(value);
}

function gitBlobSha(bytes){
 return createHash('sha1')
  .update(`blob ${bytes.length}\0`)
  .update(bytes).digest('hex');
}

async function publicGet(resource,{signal}={}){
 need(
  /^git\/(?:commits|trees|blobs)\/[a-f0-9]{40}$/.test(resource),
  'SOURCE_RESOURCE_DENIED'
 );

 const response=await fetch(API+resource,{
  method:'GET',
  redirect:'error',
  credentials:'omit',
  headers:{
   Accept:'application/vnd.github+json',
   'User-Agent':'zgmini-cline-source-reader-v1',
   'X-GitHub-Api-Version':'2022-11-28'
  },
  signal:signal
    ?AbortSignal.any([
      signal,
      AbortSignal.timeout(SOURCE_REQUEST_TIMEOUT_MS)
     ])
    :AbortSignal.timeout(SOURCE_REQUEST_TIMEOUT_MS)
 });

 need(response.ok,'SOURCE_HTTP_READ_FAILED');
 need(response.body,'SOURCE_RESPONSE_MISSING');

 const reader=response.body.getReader();
 const chunks=[];
 let size=0;

 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   need(size<=MAX_RESPONSE,'SOURCE_RESPONSE_LIMIT');
   chunks.push(Buffer.from(value));
  }
 }catch(error){
  try{await reader.cancel();}catch{}
  throw error;
 }finally{
  reader.releaseLock();
 }

 return JSON.parse(
  new TextDecoder('utf-8',{fatal:true})
   .decode(Buffer.concat(chunks))
 );
}

export async function acquireDevelopmentOriginals(
 request,
 approvedSpec,
 {githubGet=publicGet,now=()=>performance.now()}={}
){
 try{
  const sdk=await loadPinnedSdk();
  need(sdk.status==='PASS','SOURCE_SDK_UNVERIFIED');

  const contract=await import(
   './cline-development-request-contract.mjs'
  );

  const validated=contract.validateDevelopmentRequest(
   request,approvedSpec
  );

  need(
   validated.status==='CONTRACT_VALID',
   'SOURCE_REQUEST_CONTRACT_REJECTED'
  );

  need(request.sourceRepository===REPO,
   'SOURCE_REPOSITORY_DENIED');

  need(validSha(request.sourceSha),
   'SOURCE_COMMIT_INVALID');

  const started=now();
  const totalSignal=AbortSignal.timeout(
   SOURCE_TOTAL_TIMEOUT_MS
  );

  // At most one commit, one root tree, each required
  // directory tree, and one blob per approved file.
  const directories=new Set();

  for(const file of validated.allowedFiles){
   const segments=file.split('/');

   for(let i=1;i<segments.length;i++){
    directories.add(segments.slice(0,i).join('/'));
   }
  }

  const requestLimit=
   2+directories.size+validated.allowedFiles.length;

  let requests=0;

  async function boundedGet(resource){
   need(
    !totalSignal.aborted&&
    now()-started<SOURCE_TOTAL_TIMEOUT_MS,
    'SOURCE_TOTAL_TIMEOUT'
   );

   need(
    requests<requestLimit,
    'SOURCE_REQUEST_BUDGET_EXHAUSTED'
   );

   requests++;

   let result;

   try{
    result=await githubGet(resource,{
     signal:totalSignal
    });
   }catch(error){
    need(!totalSignal.aborted&&
     now()-started<SOURCE_TOTAL_TIMEOUT_MS,
     'SOURCE_TOTAL_TIMEOUT');

    if(error?.name==='TimeoutError'){
     need(false,'SOURCE_HTTP_TIMEOUT');
    }

    throw error;
   }

   need(
    !totalSignal.aborted&&
    now()-started<SOURCE_TOTAL_TIMEOUT_MS,
    'SOURCE_TOTAL_TIMEOUT'
   );

   return result;
  }

  const commit=await boundedGet(
   'git/commits/'+request.sourceSha
  );

  need(
   commit?.sha===request.sourceSha&&
   validSha(commit.tree?.sha),
   'SOURCE_COMMIT_MISMATCH'
  );

  const trees=new Map();

  async function getTree(sha){
   need(validSha(sha),'SOURCE_TREE_SHA_INVALID');

   if(!trees.has(sha)){
    const result=await boundedGet('git/trees/'+sha);

    need(
     result?.sha===sha&&
     result.truncated===false&&
     Array.isArray(result.tree),
     'SOURCE_TREE_UNVERIFIED'
    );

    trees.set(sha,result.tree);
   }

   return trees.get(sha);
  }

  const files=[];
  let total=0;

  for(const file of validated.allowedFiles){
   let treeSha=commit.tree.sha;
   const segments=file.split('/');
   let entry;

   for(let i=0;i<segments.length;i++){
    const rows=await getTree(treeSha);
    const matches=rows.filter(
     row=>row.path===segments[i]
    );

    need(matches.length===1,
     'SOURCE_PATH_NOT_FOUND');

    entry=matches[0];

    need(validSha(entry.sha),
     'SOURCE_ENTRY_SHA_INVALID');

    if(i<segments.length-1){
     need(
      entry.type==='tree'&&entry.mode==='040000',
      'SOURCE_DIRECTORY_MODE_DENIED'
     );

     treeSha=entry.sha;
    }
   }

   need(
    entry.type==='blob'&&entry.mode==='100644',
    'SOURCE_FILE_MODE_DENIED'
   );

   const blob=await boundedGet(
    'git/blobs/'+entry.sha
   );

   need(
    blob?.sha===entry.sha&&
    blob.encoding==='base64'&&
    typeof blob.content==='string'&&
    Number.isSafeInteger(blob.size)&&
    blob.size>=0&&blob.size<=MAX_FILE,
    'SOURCE_BLOB_INVALID'
   );

   const encoded=blob.content.replace(/\s/g,'');

   need(
    encoded.length<=Math.ceil(MAX_FILE/3)*4,
    'SOURCE_FILE_LIMIT'
   );

   const bytes=Buffer.from(encoded,'base64');

   need(
    bytes.toString('base64')===encoded&&
    bytes.length===blob.size&&
    gitBlobSha(bytes)===entry.sha,
    'SOURCE_BLOB_INTEGRITY_MISMATCH'
   );

   total+=bytes.length;

   need(total<=MAX_TOTAL,
    'SOURCE_TOTAL_LIMIT');

   let content;

   try{
    content=new TextDecoder('utf-8',{
     fatal:true,
     ignoreBOM:true
    }).decode(bytes);
   }catch{
    need(false,'SOURCE_UTF8_INVALID');
   }

   need(
    Buffer.from(content,'utf8').equals(bytes)&&
    !content.includes('\0'),
    'SOURCE_UTF8_INVALID'
   );

   files.push({
    path:file,
    mode:'100644',
    content
   });
  }

  return {
   status:'PASS',
   code:'DEVELOPMENT_ORIGINALS_VERIFIED',
   originals:{
    sourceSha:request.sourceSha,
    files
   },
   evidence:{
    filesVerified:files.length,
     githubRequests:requests,
     githubRequestLimit:requestLimit,
     sourceDurationMs:Math.ceil(now()-started),
    bytesVerified:total,
    sourceSha:request.sourceSha,
    operationalWrites:0
   }
  };

 }catch(error){
  return {
   status:'BLOCKED',
   code:/^SOURCE_[A-Z0-9_]+$/.test(error?.code??'')
    ?error.code
    :'SOURCE_READ_FAILED',
   operationalWrites:0
  };
 }
}