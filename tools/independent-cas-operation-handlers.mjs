import path from 'node:path';

/**
 * Creates operation-scoped handlers without eagerly loading observer modules.
 * Each observer is imported only after the request has been authenticated,
 * routed, and admitted by the durable per-request claim path.
 */
export function createIndependentCasOperationHandlers({maintenance,controlRoot='E:/ZGmini/automation/pc-control',env=process.env,observe,isAlive,policy,io,readAcl,run}={}){
 const cas=async({request,identity})=>{
  const observer=observe??(await import('./independent-cas-local-observation.mjs')).observeLocalCas;
  return observer({request,identity,root:maintenance,
   startup:path.join(env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive});
 };
 return Object.freeze({
  CAS:cas,
  CONTROLLER_B:async({request})=>{
   const {observeIndependentControllerB,controllerBObservationResult}=await import('./independent-controller-b-observation.mjs');
   return controllerBObservationResult(observeIndependentControllerB({
    root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io}));
  },
  WRITER_INSTALL:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const {observeIndependentWriter}=await import('./independent-cas-writer-observation.mjs');
   const result=await observeIndependentWriter();
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  },
  WRITER_REFRESH:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const {observeIndependentWriterBundleRefresh}=await import('./independent-cas-writer-observation.mjs');
   const result=await observeIndependentWriterBundleRefresh({root:controlRoot,policy,readAcl:()=>readAcl({run})});
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  }
 });
}
