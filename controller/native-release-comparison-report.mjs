import {createHash} from 'node:crypto';
export function projectComparisonReport(result,{maxBytes=8192}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,operationalWrites:0,d1Writes:0,sqliteOpened:false});
 if(result?.status!=='PASS')return unknown('COMPARISON_UNVERIFIED');
 if(!Array.isArray(result.files)||!Number.isSafeInteger(result.denominator)||result.denominator<1)return unknown('COMPARISON_REPORT_INVALID');
 const counts={match:0,mismatch:0,missingOnGitHub:0,githubOnly:0};
 for(const f of result.files){if(!Object.hasOwn(counts,f.state)||typeof f.path!=='string')return unknown('COMPARISON_REPORT_INVALID');counts[f.state]++;}
 if(counts.match+counts.mismatch+counts.missingOnGitHub!==result.denominator||Object.keys(counts).some(k=>counts[k]!==result.counts?.[k]))return unknown('COMPARISON_REPORT_COUNTS_INVALID');
 const {files,...summary}=result;
 const report={...summary,detailCount:files.length,detailSha256:createHash('sha256').update(JSON.stringify(files)).digest('hex'),detailDelivery:'NOT_DELIVERED'};
 if(Buffer.byteLength(JSON.stringify(report))>maxBytes)return unknown('COMPARISON_REPORT_TOO_LARGE');
 return report;
}
