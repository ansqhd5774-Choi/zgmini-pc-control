// Pure monitoring decision; execution and observation are separate.
export function monitorVerdict({coverageComplete=false,executionStatus=null,evidenceVerified=false,newResult=null}={}){
 const known=['PASS','BLOCKED','FAILED','RUNNING'].includes(executionStatus)?executionStatus:null;
 const observation=!coverageComplete?'INCOMPLETE':known==='RUNNING'?(evidenceVerified?'RUNNING':'INCOMPLETE'):newResult===false?'NO_UPDATE':newResult!==true||!known||!evidenceVerified?'INCOMPLETE':known;
 return {observation,executionStatus:known};
}
