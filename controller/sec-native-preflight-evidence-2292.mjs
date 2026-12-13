// #2292: validate operator-provided metadata; never treat CI or missing provenance as Native evidence.
const required=new Set([
 'lib/ionq-submissions-public.mjs','lib/company-public-directory.mjs',
 'lib/company-security-identity.mjs','lib/company-detail-route.mjs',
 'lib/ionq-filing-public.mjs','lib/ionq-financial-history-public.mjs',
 'lib/ionq-supplemental-public.mjs','scripts/pc-writer/d1.mjs',
 'scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs'
]);
export function assessSecNativePreflight(report,{operatorPcVerified=false,executionProvenanceVerified=false}={}){
 const fail=code=>({status:'STATE_UNKNOWN',code,accepted:false});
 if(operatorPcVerified!==true||executionProvenanceVerified!==true)return fail('OPERATING_PC_PROVENANCE_UNVERIFIED');
 if(!report||typeof report!=='object'||Array.isArray(report))return fail('NATIVE_REPORT_INVALID');
 if(report.schema!=='ZGMINI_SEC_NATIVE_PREFLIGHT_2292_V1'||report.status!=='PASS'||
    report.code!=='SEC_NATIVE_TEN_FILES_PIN_VERIFIED'||report.manifestSha256Matches!==true||
    report.manifestIdentityMatches!==true||report.providerCalls!==0||report.d1Writes!==0||
    report.operationalWrites!==0)return fail('NATIVE_REPORT_NOT_PASS');
 if(!Array.isArray(report.files)||report.files.length!==required.size)return fail('NATIVE_REPORT_FILE_SET_INVALID');
 const seen=new Set();
 for(const row of report.files){
  if(!row||typeof row!=='object'||!required.has(row.path)||seen.has(row.path)||
     row.manifestEntries!==1||row.state!=='PIN_VERIFIED'||row.sha256Matches!==true)
   return fail('NATIVE_REPORT_FILE_SET_INVALID');
  seen.add(row.path);
 }
 return {status:'PASS',code:'NATIVE_PREFLIGHT_METADATA_ACCEPTED',accepted:true};
}
