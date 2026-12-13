// Pure monitoring decision candidate; no network, writes or retries.
export function monitorVerdict({coverageComplete=false,executionStatus=null,evidenceVerified=false,newResult=null}={}){
 const known=['PASS','BLOCKED','FAILED','RUNNING'].includes(executionStatus)?executionStatus:null;
 const observation=!coverageComplete?'INCOMPLETE':newResult===false?'NO_UPDATE':newResult!==true||!known?'INCOMPLETE':known==='PASS'&&!evidenceVerified?'INCOMPLETE':known;
 return {observation,executionStatus:known};
}
