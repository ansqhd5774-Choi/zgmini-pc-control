import path from 'node:path';
import {observeLocalCas} from './independent-cas-local-observation.mjs';
import {observeIndependentControllerB,controllerBObservationResult} from './independent-controller-b-observation.mjs';
import {observeIndependentWriter,observeIndependentWriterBundleRefresh} from './independent-cas-writer-observation.mjs';

/**
 * Creates per-operation handlers. Platform dependencies are injected so the
 * common runtime does not import implementation-specific observers.
 */
export function createIndependentCasOperationHandlers({maintenance,controlRoot='E:/ZGmini/automation/pc-control',env=process.env,observe=observeLocalCas,isAlive,policy,io,readAcl,run}={}){
 const cas=({request,identity})=>observe({request,identity,root:maintenance,
  startup:path.join(env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive});
 return Object.freeze({
  CAS:cas,
  CONTROLLER_B:({request})=>controllerBObservationResult(observeIndependentControllerB({
   root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io})),
  WRITER_INSTALL:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const result=await observeIndependentWriter();
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  },
  WRITER_REFRESH:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const result=await observeIndependentWriterBundleRefresh({root:controlRoot,policy,readAcl:()=>readAcl({run})});
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  }
 });
}
