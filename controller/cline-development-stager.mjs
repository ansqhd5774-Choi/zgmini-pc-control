import fs from 'node:fs';
import {attestOwnerPcJobEvent} from './common.mjs';
import {validateDevelopmentIntake} from './cline-development-approval.mjs';
import {
 stageDevelopmentApproval,developmentStageFile
} from './cline-development-stage.mjs';

import {
 createDevelopmentManifestReader
} from './cline-development-manifest-reader.mjs';

const OPERATION='cline-development-proposal';

// Called only by the existing credential-isolated Stager.
// No token or HTTP response is returned to Worker.
export async function runDevelopmentStager({
 event,env,policy,fetchImpl=fetch
}={}){
 let raw;

 try{
  raw=JSON.parse(event?.issue?.body??'');
 }catch{
  return null;
 }

 if(raw?.operation!==OPERATION)return null;

 try{
  let reader;

  try{
   attestOwnerPcJobEvent(event,env,policy);
   validateDevelopmentIntake(raw);

   fs.lstatSync(developmentStageFile(env));

   return {
    status:'BLOCKED',
    code:'DEV_STAGE_ALREADY_EXISTS'
   };

  }catch(error){
   if(error.code!=='ENOENT'){
    // Continue through the existing authorization contract.
    // It writes the established blocked receipt when appropriate.
   }
  }

  return await stageDevelopmentApproval({
   event,env,policy,

   // Credential access follows existing event authorization.
   readManifest:async query=>{
    try{
    fs.lstatSync(developmentStageFile(env));

    throw Object.assign(
     Error('DEV_STAGE_ALREADY_EXISTS'),
     {code:'DEV_STAGE_ALREADY_EXISTS'}
    );

   }catch(error){
    if(error.code!=='ENOENT')throw error;
   }

   reader??=createDevelopmentManifestReader({
     token:env.GITHUB_TOKEN,
     fetchImpl
    });

    return reader(query);
   }
  });

 }catch(error){
  return {
   status:'BLOCKED',
   code:error?.code==='EEXIST'
    ?'DEV_STAGE_ALREADY_EXISTS'
    :'DEV_STAGE_TRANSPORT_FAILED'
  };
 }
}