import {monitorCoverage} from './7057-monitor-coverage.mjs';
import {monitorVerdict} from './7057-monitor-verdict.mjs';
import {verifyDeliveredProposal} from './7057-monitor-integrity.mjs';
import {monitorDedup} from './7057-monitor-dedup.mjs';
// Read-only integration candidate. No writes, network or operational retries.
export function evaluateMonitorCycle({required,observed,newResult,executionStatus,executionEvidenceVerified=false,bytes,receipt,expected,inventory}={}){
 const coverage=monitorCoverage(required,observed);
 const base=monitorVerdict({coverageComplete:coverage.coverageComplete,newResult,executionStatus,evidenceVerified:executionEvidenceVerified===true});
 const result={...base,coverage,integrity:null,dedup:null,newCandidate:false};
 if(!coverage.coverageComplete||newResult!==true||base.executionStatus!=='PASS')return result;
 const integrity=verifyDeliveredProposal(bytes,receipt,expected);
 const dedup=monitorDedup(integrity,inventory);
 const observation=integrity.verified&&dedup==='NEW_CANDIDATE'?'PASS':integrity.verified&&dedup==='ALREADY_RECORDED'?'NO_UPDATE':'INCOMPLETE';
 return {...result,observation,integrity:{verified:integrity.verified,code:integrity.code},dedup,newCandidate:observation==='PASS'};
}
