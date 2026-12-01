import path from 'node:path';
import {observeLocalCas} from './independent-cas-local-observation.mjs';
import {observeIndependentControllerB,controllerBObservationResult} from './independent-controller-b-observation.mjs';
import {observeIndependentWriter,observeIndependentWriterBundleRefresh} from './independent-cas-writer-observation.mjs';
import {observeWriterWithCas,observeWriterBundleRefreshWithCas} from './independent-cas-writer-observation-bridge.mjs';

/**
 * Creates per-operation handlers. Platform dependencies are injected so the
 * common runtime does not import implementation-specific observers.
 */
export function createIndependentCasOperationHandlers({maintenance,env=process.env,observe=observeLocalCas,isAlive,policy,io,readAcl,run}={}){
 const cas=({request,identity})=>observe({request,identity,root:maintenance,
  startup:path.join(env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive});
 return Object.freeze({
  CAS:cas,
  CONTROLLER_B:({request})=>controllerBObservationResult(observeIndependentControllerB({
   root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io})),
  WRITER_INSTALL:({request,identity})=>observeWriterWithCas({request,identity,observeCas:cas,observeWriter:observeIndependentWriter}),
  WRITER_REFRESH:({request,identity})=>observeWriterBundleRefreshWithCas({request,identity,policy,
   readAcl:()=>readAcl({run}),observeCas:cas,observeBundle:observeIndependentWriterBundleRefresh})
 });
}
