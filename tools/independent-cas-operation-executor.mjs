import {independentCasObservationRoute} from './independent-cas-operation-router.mjs';
const blocked=()=>({status:'BLOCKED',code:'UNREGISTERED_OPERATION',executionAuthorized:false});
/**
 * Dispatch one admitted operation to an injected, operation-scoped handler.
 * This module deliberately imports no platform/runtime observers.
 */
export async function executeIndependentCasObservation({request,identity,handlers}={}){
 const route=independentCasObservationRoute(request?.operation);
 if(!route||!handlers||typeof handlers[route]!=='function')return blocked();
 try{
  const result=await handlers[route]({request,identity});
  if(!result||typeof result!=='object'||typeof result.status!=='string')
   return {status:'UNKNOWN',code:'INVALID_OPERATION_RESULT',executionAuthorized:false};
  return result;
 }catch{
  return {status:'UNKNOWN',code:'OPERATION_HANDLER_EXCEPTION',executionAuthorized:false};
 }
}
