import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const PRIVATE_REPOSITORY =
 'ansqhd5774-Choi/zgmini-private-results';

const LIMIT=1024*1024;

const digest=(bytes,algorithm='sha256')=>
 createHash(algorithm).update(bytes).digest('hex');

function requireCondition(value,code){
 if(!value)throw Object.assign(Error(code),{code});
}

export async function deliverDevelopmentProposal({
 workspace,requestId,sourceSha,proposal,api
}={}){
 const pending={
  status:'PENDING',
  code:'DEV_PRIVATE_DELIVERY_PENDING'
 };

 try{
  requireCondition(
   typeof api==='function'&&
   typeof workspace==='string'&&
   path.isAbsolute(workspace)&&
   typeof requestId==='string'&&
   /^[a-zA-Z0-9-]{1,100}$/.test(requestId)&&
   /^[a-f0-9]{40}$/.test(sourceSha??'')&&
   proposal?.status==='PROPOSAL_STORED'&&
   proposal.fileName==='CLINE_PROPOSAL.json'&&
   proposal.proposalOnly===true&&
   /^[a-f0-9]{64}$/.test(proposal.sha256??'')&&
   Number.isSafeInteger(proposal.bytes)&&
   proposal.bytes>0&&proposal.bytes<=LIMIT,
   'DEV_PRIVATE_INPUT_INVALID'
  );

  const root=fs.realpathSync.native(workspace);

  requireCondition(
   fs.lstatSync(workspace).isDirectory()&&
   !fs.lstatSync(workspace).isSymbolicLink()&&
   path.relative(workspace,root)==='',
   'DEV_PRIVATE_LOCAL_MISMATCH'
  );

  const file=path.join(root,'CLINE_PROPOSAL.json');
  const stat=fs.lstatSync(file);

  requireCondition(
   stat.isFile()&&!stat.isSymbolicLink()&&
   stat.nlink===1&&stat.size===proposal.bytes&&
   path.relative(file,fs.realpathSync.native(file))==='',
   'DEV_PRIVATE_LOCAL_MISMATCH'
  );

  const bytes=fs.readFileSync(file);

  requireCondition(
   bytes.length===proposal.bytes&&
   digest(bytes)===proposal.sha256,
   'DEV_PRIVATE_LOCAL_MISMATCH'
  );

  const artifact=JSON.parse(bytes.toString('utf8'));

  requireCondition(
   artifact.schema==='ZGMINI_CLINE_STORED_PROPOSAL_V1'&&
   artifact.evidence?.status==='RESULT_VALID'&&
   artifact.evidence.sourceSha===sourceSha&&
   artifact.patch?.status==='PATCH_VALID'&&
   artifact.patch.requestId===requestId&&
   artifact.patch.sourceSha===sourceSha&&
   Array.isArray(artifact.patch.changes)&&
   artifact.patch.changes.length===proposal.changesCount&&
   artifact.evidence.changesCount===proposal.changesCount&&
   proposal.changesCount>0,
   'DEV_PRIVATE_LOCAL_MISMATCH'
  );

  const repo=await api('repos/'+PRIVATE_REPOSITORY);

  requireCondition(
   repo?.id===1483026037&&
   repo.owner?.id===327938088&&
   repo.full_name===PRIVATE_REPOSITORY&&
   repo.private===true&&
   repo.visibility==='private'&&
   repo.permissions?.push===true,
   'DEV_PRIVATE_DESTINATION_UNVERIFIED'
  );

  const relative=
   'cline-development/'+requestId+'/'+
   sourceSha+'/'+proposal.sha256+'.json';

  const endpoint=
   'repos/'+PRIVATE_REPOSITORY+'/contents/'+relative;

  const blobSha=createHash('sha1')
   .update(Buffer.from('blob '+bytes.length+'\0'))
   .update(bytes).digest('hex');

  function matches(value){
   return value?.type==='file'&&
    value.sha===blobSha&&
    value.size===bytes.length;
  }

  let prior;

  try{
   prior=await api(endpoint);
  }catch(error){
   if(error?.status!==404)throw error;
  }

  if(prior){
   requireCondition(
    matches(prior),
    'DEV_PRIVATE_REMOTE_CONFLICT'
   );
  }else{
   await api(endpoint,{
    method:'PUT',
    body:{
     message:'chore(cline): deliver proposal '+requestId,
     content:bytes.toString('base64')
    }
   });
  }

  const observed=await api(endpoint);

  requireCondition(
   matches(observed),
   'DEV_PRIVATE_READBACK_UNVERIFIED'
  );

  return {
   status:'DELIVERED',
   code:'DEV_PRIVATE_DELIVERY_VERIFIED',
   repository:PRIVATE_REPOSITORY,
   path:relative,
   requestId,
   sourceSha,
   sha256:proposal.sha256,
   blobSha,
   bytes:bytes.length,
   proposalOnly:true
  };

 }catch(error){
  const known=[
   'DEV_PRIVATE_INPUT_INVALID',
   'DEV_PRIVATE_LOCAL_MISMATCH',
   'DEV_PRIVATE_DESTINATION_UNVERIFIED',
   'DEV_PRIVATE_REMOTE_CONFLICT',
   'DEV_PRIVATE_READBACK_UNVERIFIED'
  ];

  return {
   ...pending,
   code:known.includes(error?.code)
    ?error.code:pending.code
  };
 }
}