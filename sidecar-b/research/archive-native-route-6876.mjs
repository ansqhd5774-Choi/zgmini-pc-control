// Source-only routing candidate. Not an installation or authorization contract.
// The caller must own the actual Core dispatch, not inspect a later selector.
// The retirement policy must be established by the approved transition effect.
export function archiveDispatchPlan({launchMode,retirementApproved=false}={}){
 if(launchMode==='LEGACY')return {action:'RUN_LEGACY_ARCHIVE',reason:'LEGACY_ROUTE_PRESERVED'};
 if(launchMode==='NATIVE'&&retirementApproved===true)return {action:'RETIRE_ARCHIVE',reason:'NATIVE_ARCHIVE_SUPERSEDED'};
 return {action:'RUN_LEGACY_ARCHIVE',reason:'EXISTING_ROUTE_PRESERVED'};
}
export function archiveDispatchResult({plan,coreExit,archiveExit}={}){
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=2147483647;
 if(!valid(coreExit))return {status:'CORE_OUTCOME_UNKNOWN',exitCode:1};
 if(plan?.action==='RETIRE_ARCHIVE')return {status:'RETIRED',exitCode:coreExit};
 if(plan?.action!=='RUN_LEGACY_ARCHIVE')return {status:'ROUTE_UNKNOWN',exitCode:coreExit||1};
 if(!valid(archiveExit))return {status:'ARCHIVE_OUTCOME_UNKNOWN',exitCode:coreExit||1};
 return {status:'LEGACY_ARCHIVE_EXECUTED',exitCode:coreExit||archiveExit};
}
