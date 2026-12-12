import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

import {
 createDevelopmentManifestReader
} from '../controller/cline-development-manifest-reader.mjs';

const token='synthetic-test-token-only';
const query={
 repository:'ansqhd5774-Choi/zgmini-pc-control',
 path:'approvals/cline-development/pc-dev-test-6568.json',
 ref:'1'.repeat(40)
};

const bytes=Buffer.from('{"synthetic":true}');

function fixture(mutate=x=>x,status=200){
 const calls=[];

 const body={
  type:'file',
  path:query.path,
  encoding:'base64',
  size:bytes.length,
  content:bytes.toString('base64'),
  sha:createHash('sha1')
   .update(`blob ${bytes.length}\0`)
   .update(bytes).digest('hex')
 };

 const read=createDevelopmentManifestReader({
  token,
  fetchImpl:async(url,options)=>{
   calls.push({url,options});

   return new Response(
    JSON.stringify(mutate({...body})),
    {status}
   );
  }
 });

 return {read,calls};
}

test('01 exact authenticated GET and verified bytes',async()=>{
 const f=fixture();
 assert.deepEqual(await f.read(query),bytes);
 assert.equal(f.calls.length,1);

 const call=f.calls[0];

 assert.equal(
  call.url,
  'https://api.github.com/repos/'+
   query.repository+'/contents/'+
   query.path+'?ref='+query.ref
 );

 assert.equal(call.options.method,'GET');
 assert.equal(call.options.redirect,'error');
 assert.equal(
  call.options.headers.Authorization,
  'Bearer '+token
 );

 assert.ok(call.options.signal instanceof AbortSignal);
});

test('02 invalid repository denied before network',async()=>{
 const f=fixture();

 await assert.rejects(
  f.read({...query,repository:'other/repo'}),
  {code:'DEV_MANIFEST_QUERY_DENIED'}
 );

 assert.equal(f.calls.length,0);
});

test('03 invalid path denied before network',async()=>{
 const f=fixture();

 await assert.rejects(
  f.read({...query,path:'../secret.json'}),
  {code:'DEV_MANIFEST_QUERY_DENIED'}
 );

 assert.equal(f.calls.length,0);
});

test('04 mutable ref denied',async()=>{
 const f=fixture();

 await assert.rejects(
  f.read({...query,ref:'main'}),
  {code:'DEV_MANIFEST_QUERY_DENIED'}
 );

 assert.equal(f.calls.length,0);
});

test('05 missing authentication denied',()=>{
 assert.throws(
  ()=>createDevelopmentManifestReader({}),
  {code:'DEV_MANIFEST_AUTH_UNAVAILABLE'}
 );
});

test('06 one request only',async()=>{
 const f=fixture();

 await f.read(query);

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_READ_ALREADY_USED'}
 );

 assert.equal(f.calls.length,1);
});

test('07 unauthorized response identified',async()=>{
 const f=fixture(x=>x,403);

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_ACCESS_DENIED'}
 );
});

test('08 missing manifest identified',async()=>{
 const f=fixture(x=>x,404);

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_NOT_FOUND'}
 );
});

test('09 returned path mismatch denied',async()=>{
 const f=fixture(x=>({...x,path:'different.json'}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_FILE_INVALID'}
 );
});

test('10 non-file response denied',async()=>{
 const f=fixture(x=>({...x,type:'symlink'}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_FILE_INVALID'}
 );
});

test('11 oversized manifest denied',async()=>{
 const f=fixture(x=>({...x,size:65537}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_FILE_INVALID'}
 );
});

test('12 invalid base64 denied',async()=>{
 const f=fixture(x=>({...x,content:x.content+'!'}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_ENCODING_INVALID'}
 );
});

test('13 changed blob digest denied',async()=>{
 const f=fixture(x=>({...x,sha:'0'.repeat(40)}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_BLOB_MISMATCH'}
 );
});

test('14 oversized HTTP body denied',async()=>{
 const f=fixture(x=>({...x,extra:'x'.repeat(140000)}));

 await assert.rejects(
  f.read(query),
  {code:'DEV_MANIFEST_RESPONSE_LIMIT'}
 );
});

test('15 network error sanitized without retry',async()=>{
 let calls=0;

 const read=createDevelopmentManifestReader({
  token,
  fetchImpl:async()=>{
   calls++;
   throw Error(token);
  }
 });

 await assert.rejects(
  read(query),
  error=>{
   assert.equal(error.code,'DEV_MANIFEST_HTTP_FAILED');
   assert.ok(!error.message.includes(token));
   return true;
  }
 );

 assert.equal(calls,1);

 await assert.rejects(
  read(query),
  {code:'DEV_MANIFEST_READ_ALREADY_USED'}
 );
});