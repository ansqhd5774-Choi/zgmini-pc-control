import {monitorCoverage} from './7057-monitor-coverage.mjs';
import {monitorVerdict} from './7057-monitor-verdict.mjs';
import {verifyDeliveredProposal} from './7057-monitor-integrity.mjs';
import {monitorDedup} from './7057-monitor-dedup.mjs';
import {verifyExecutionReport} from './7057-monitor-execution.mjs';
// Read-only candidate. Transport authenticity is not established here.
export function evaluateMonitorCycle({required,observed,newResult,executionStatus,report,expectedExecution,bytes,receipt,expected,inventory}={}){
 const coverage=monitorCoverage(required,observed);
 const execution=verifyExecutionReport(report,expectedExecution);
 const consistent=execution.verified&&execution.executionStatus===executionStatus;
 const base=monitorVerdict({coverageComplete:coverage.coverageComplete,newResult,executionStatus,evidenceVerified:consistent});
 const result={...base,coverage,execution,integrity:null,dedup:null,newCandidate:false};
 if(!coverage.coverageComplete||newResult!==true||base.executionStatus!=='PASS'||!consistent)return result;
 if(expected?.requestId!==expectedExecution.requestId||expected?.sourceSha!==expectedExecution.sourceSha)return {...result,observation:'INCOMPLETE'};
 const integrity=verifyDeliveredProposal(bytes,receipt,expected);
 const dedup=monitorDedup(integrity,inventory);
 const observation=integrity.verified&&dedup==='NEW_CANDIDATE'?'PASS':integrity.verified&&dedup==='ALREADY_RECORDED'?'NO_UPDATE':'INCOMPLETE';
 return {...result,observation,integrity:{verified:integrity.verified,code:integrity.code},dedup,newCandidate:observation==='PASS'};
}
