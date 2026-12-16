// Validate observed report identity and consistency, not transport authenticity.
export function verifyExecutionReport(report,expected){
 const fail=code=>({verified:false,code});
 if(report?.schema!=='ZGMINI_PC_RESULT_V1'||report.controlRepository!=='ansqhd5774-Choi/zgmini-pc-control'||report.operation!=='cline-development-proposal')return fail('REPORT_SCHEMA');
 if(!Number.isSafeInteger(expected?.runId)||expected.runId<=0||!Number.isSafeInteger(expected.attempt)||expected.attempt<=0||!Number.isSafeInteger(expected.seat)||expected.seat<=0||!expected.requestId||report.jobId!==`run-${expected.runId}-${expected.attempt}-seat-${expected.seat}`||report.requestId!==expected.requestId||report.seat!==expected.seat)return fail('REPORT_IDENTITY');
 for(const [key,value] of [['requestedSourceSha',expected.sourceSha],['actualExecutionSha',expected.executionSha]])if(!/^[a-f0-9]{40}$/.test(value??'')||report[key]!==value)return fail('REPORT_SOURCE');
 if(!['PASS','BLOCKED','FAILED'].includes(report.status)||report.result?.status!==report.status||report.result?.code!==report.code||report.returnContract?.status!=='COMPLETE'||report.returnContract?.executionStatusUnchanged!==true)return fail('REPORT_STATUS');
 const start=Date.parse(report.startedAt),end=Date.parse(report.finishedAt);
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return fail('REPORT_TIME');
 return {verified:true,code:'REPORT_CONSISTENT',executionStatus:report.status,elapsedMs:end-start};
}
