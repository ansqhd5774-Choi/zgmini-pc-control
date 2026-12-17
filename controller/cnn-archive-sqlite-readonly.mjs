import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {CAPACITY_SQL,PAGE_SQL,verifyArchiveWithPreflight} from './cnn-archive-parity-readonly.mjs';

// Isolated adapter only. Caller supplies an approved file and D1 client.
// A single local read transaction spans both samples; D1 remains non-atomic.
export function archiveFileIdentity(sqlitePath,verifiedRoot){
 if(!path.isAbsolute(sqlitePath)||!path.isAbsolute(verifiedRoot))throw Error('UNSAFE_PATH');
 const root=fs.realpathSync(verifiedRoot), resolved=fs.realpathSync(sqlitePath), rel=path.relative(root,resolved);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('UNSAFE_PATH');
 const stat=fs.lstatSync(sqlitePath,{bigint:true});
 if(!stat.isFile()||stat.isSymbolicLink()||stat.ino<=0n)throw Error('UNSAFE_PATH');
 return {resolved,dev:stat.dev,ino:stat.ino};
}
export async function verifyArchiveFromFile({sqlitePath,d1Client,core,verifiedRoot=path.dirname(sqlitePath)}){
 let db,phase='SQLITE_PATH_CHECK';
 try{
  const before=archiveFileIdentity(sqlitePath,verifiedRoot);
  phase='SQLITE_OPEN';db=new DatabaseSync(before.resolved,{readOnly:true,timeout:1000});
  phase='SQLITE_IDENTITY_CHECK';const after=archiveFileIdentity(sqlitePath,verifiedRoot);
  if(before.resolved!==after.resolved||before.dev!==after.dev||before.ino!==after.ino)throw Error('FILE_CHANGED');
  phase='SQLITE_READ_TRANSACTION';
  db.exec('PRAGMA query_only=ON; BEGIN');
  const localQuery=async(sql,args)=>{
   if(sql===CAPACITY_SQL&&Array.isArray(args)&&args.length===0)return db.prepare(CAPACITY_SQL).all();
   if(sql!==PAGE_SQL||!Array.isArray(args)||args.length!==2||typeof args[0]!=='string'||!Number.isSafeInteger(args[1])||args[1]<1||args[1]>100)throw Error('QUERY_DENIED');
   return db.prepare(PAGE_SQL).all(...args);
  };
  const result=await verifyArchiveWithPreflight({localQuery,d1Client,core});
  return {...result,localSnapshot:'SINGLE_READ_TRANSACTION',remoteSnapshot:'NON_ATOMIC'};
 }catch{return {status:'UNKNOWN',evidenceScope:'READ_ONLY_ADAPTER_FAILURE',diagnostic:{phase,code:'CNN_ARCHIVE_SQLITE_UNVERIFIED'}};}
 finally{if(db){try{db.close();}catch{}}}
}
