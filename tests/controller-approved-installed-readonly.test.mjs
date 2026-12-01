import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {verifyApprovedInstalledController,verifyApprovedInstalledFromCli} from '../tools/controller-approved-installed-check.mjs';

test('read-only source-to-installed check authenticates real Git history and rejects post-install drift',async()=>{
 const sourceSha='555f95708984580cd7d5a0fd05a80b718e867710';
 const mainSha='b127da6102806ceaed2e5aa7d3490f6323b80420';
 const approvalMergeSha='ac0e806a929bcab05b72115edd5d673b172839f3';
 const cwd=new URL('../',import.meta.url);
 const git=args=>execFileSync('git',['--no-replace-objects',...args],{cwd,windowsHide:true,timeout:15000,maxBuffer:8*1024*1024});
 const base='repos/ansqhd5774-Choi/zgmini-pc-control';
 const getJson=async route=>{
  if(route===base+'/branches/main')return {name:'main',commit:{sha:mainSha}};
  if(route===base+'/pulls/4260')return {number:4260,merged:true,merge_commit_sha:approvalMergeSha,
   base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,owner:{id:327938088}}}};
  throw Error('UNEXPECTED_READER_ROUTE');
 };
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'approved-installed-'));
 try{
  const {readApprovedControllerEvidence,decodeControllerProofEvidence}=await import('../tools/public-controller-tree-proof.mjs');
  const evidence=await readApprovedControllerEvidence({sourceSha,getJson,git});
  const {proof}=decodeControllerProofEvidence({bytes:evidence.bytes,expectedSha256:evidence.sha256,expectedSourceSha:sourceSha});
  for(const rel of Object.keys(proof.files)){
   const target=path.join(root,rel);fs.mkdirSync(path.dirname(target),{recursive:true});
   fs.writeFileSync(target,git(['show',sourceSha+':'+rel]));
  }
  const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:sourceSha,controllerFiles:proof.files};
  fs.writeFileSync(path.join(root,'host.json'),JSON.stringify(host));
  const passed=await verifyApprovedInstalledController({root,sourceSha,getJson,git});
  assert.equal(passed.status,'VERIFIED_READONLY');
  assert.equal(passed.filesVerified,Object.keys(proof.files).length);
  assert.equal(passed.executionAuthorized,false);
  const cli=await verifyApprovedInstalledFromCli(
   ['--source-sha',sourceSha,'--root',root],
   {cwd,run:(command,args)=>{
    if(command==='git')return git(args[0]==='--no-replace-objects'?args.slice(1):args);
    if(command==='gh')return Buffer.from(JSON.stringify(
     args.at(-1)===base+'/branches/main'
      ? {name:'main',commit:{sha:mainSha}}
      : {number:4260,merged:true,merge_commit_sha:approvalMergeSha,
         base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control',
          id:1442936296,owner:{id:327938088}}}}
    ));
    throw Error('UNEXPECTED_COMMAND');
   }});
  assert.equal(cli.status,'VERIFIED_READONLY');
  assert.equal(cli.filesVerified,Object.keys(proof.files).length);
  assert.equal(cli.executionAuthorized,false);
  await assert.rejects(
   verifyApprovedInstalledFromCli(['--source-sha',sourceSha,'--root','relative']),
   /APPROVED_INSTALLED_USAGE/);
  const changed=Object.keys(proof.files)[0];
  fs.writeFileSync(path.join(root,changed),'modified after installation');
  await assert.rejects(verifyApprovedInstalledController({root,sourceSha,getJson,git}),/INSTALLED_PROOF_BYTES_MISMATCH/);
  await assert.rejects(verifyApprovedInstalledController({root,sourceSha,getJson:async()=>({name:'main',commit:{sha:'0'.repeat(40)}}),git}),/APPROVED_SOURCE_LOCAL_MAIN/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
