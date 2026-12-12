import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {
 validateDevelopmentResult
} from './cline-development-result-contract.mjs';

const NAME='CLINE_PROPOSAL.json';
const LIMIT=1024*1024;
const fail=code=>({status:'BLOCKED',code});

export function storeDevelopmentProposal(
 workspace,input,result
){
 let checked,patch;

 try{
  const snapshot=structuredClone({input,result});
  checked=validateDevelopmentResult(
   snapshot.input,snapshot.result
  );
  if(checked.status!=='RESULT_VALID'){
   return fail('DEV_PROPOSAL_INVALID');
  }
  patch=snapshot.result.patch;
 }catch{
  return fail('DEV_PROPOSAL_INVALID');
 }

 let root;

 try{
  if(typeof workspace!=='string'||
     !path.isAbsolute(workspace)){
   return fail('DEV_PROPOSAL_WORKSPACE_INVALID');
  }

  const stat=fs.lstatSync(workspace);

  if(!stat.isDirectory()||stat.isSymbolicLink()){
   return fail('DEV_PROPOSAL_WORKSPACE_INVALID');
  }

  root=fs.realpathSync(workspace);

  if(path.relative(root,path.resolve(workspace))!==''){
   return fail('DEV_PROPOSAL_WORKSPACE_INVALID');
  }
 }catch{
  return fail('DEV_PROPOSAL_WORKSPACE_INVALID');
 }

 const bytes=Buffer.from(JSON.stringify({
  schema:'ZGMINI_CLINE_STORED_PROPOSAL_V1',
  evidence:checked,
  patch
 })+'\n','utf8');

 if(bytes.length>LIMIT){
  return fail('DEV_PROPOSAL_SIZE_LIMIT');
 }

 const target=path.join(root,NAME);
 const digest=createHash('sha256')
  .update(bytes).digest('hex');

 let fd;
 let created=false;

 try{
  fd=fs.openSync(target,'wx',0o600);
  created=true;

  fs.writeFileSync(fd,bytes);
  fs.fsyncSync(fd);
  fs.closeSync(fd);
  fd=undefined;

  const stat=fs.lstatSync(target);

  if(!stat.isFile()||
     stat.isSymbolicLink()||
     stat.nlink!==1||
     stat.size!==bytes.length){
   throw Error('PROPOSAL_FILE_INVALID');
  }

  const actual=createHash('sha256')
   .update(fs.readFileSync(target)).digest('hex');

  if(actual!==digest){
   throw Error('PROPOSAL_HASH_MISMATCH');
  }

  return {
   status:'PROPOSAL_STORED',
   code:'DEV_PROPOSAL_LOCAL_VERIFIED',
   fileName:NAME,
   sha256:digest,
   bytes:bytes.length,
   changesCount:checked.changesCount,
   proposalOnly:true
  };
 }catch(error){
  if(fd!==undefined){
   try{fs.closeSync(fd);}catch{}
  }

  if(!created&&error?.code==='EEXIST'){
   return fail('DEV_PROPOSAL_ALREADY_EXISTS');
  }

  // Retain incomplete files for inspection.
  // Never delete or overwrite an existing proposal.
  return fail('DEV_PROPOSAL_STORE_FAILED');
 }
}