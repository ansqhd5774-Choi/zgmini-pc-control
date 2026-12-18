// #8072 Read-only evidence join. Trusted readers must be bound by the protected host.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {sharedOpsAuthFilesV2,sharedAuthManifestPaths} from './shared-ops-install-approval.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const parse=b=>{if(!Buffer.isBuffer(b)||b.length<2||b.length>4194304)throw Error('INVALID_EVIDENCE_BYTES');return JSON.parse(b.toString('utf8'));};
export function createApprovedSourceVerifier({readAuthenticatedGeneration,validateInstallApproval,readAuthenticatedSourceFile,independentCasFiles}={}){
 if(typeof readAuthenticatedGeneration!=='function'||typeof validateInstallApproval!=='function'||typeof readAuthenticatedSourceFile!=='function'||!Array.isArray(independentCasFiles)||independentCasFiles.length!==19||new Set(independentCasFiles).size!==19)throw Error('SOURCE_AUTHORITY_REQUIRED');
 const files=Object.freeze([...independentCasFiles]);
 return async function verifyApprovedSource(binding){
  try{
   if(binding?.repository!=='ansqhd5774-Choi/zgmini-pc-control'||!hex(binding.sourceSha,40)||!['installManifestSha256','bundleManifestSha256','watchdogSourceSha256'].every(k=>hex(binding[k],64)))return false;
   const g=await readAuthenticatedGeneration(binding);
   if(!g||!uuid(g.requestId)||!hex(g.mainSha,40))return false;
   const keys=['approvalBytes','journalBytes','snapshotBytes','checkpointBytes','installBytes','transitionOwnerBytes'];
   const bytes=Object.fromEntries(keys.map(k=>[k,Buffer.from(g[k])]));
   const a=validateInstallApproval(parse(bytes.approvalBytes)),j=parse(bytes.journalBytes),s=parse(bytes.snapshotBytes),c=parse(bytes.checkpointBytes),m=parse(bytes.installBytes),t=parse(bytes.transitionOwnerBytes);
   if(a.requestId!==g.requestId||a.sourceSha!==binding.sourceSha||!isDeepStrictEqual(s.approval,a)||j.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||j.requestId!==a.requestId||j.sourceSha!==a.sourceSha||j.status!=='PASS'||j.stage!=='HEALTHY_AFTER_RELEASE'||j.code!=='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED')return false;
   if(t.schema!=='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'||t.requestId!==a.requestId||t.targetSourceSha!==a.sourceSha||t.approvalSha256!==hash(bytes.approvalBytes)||c.schema!=='ZGMINI_WATCHDOG_CAS_POSTCHECK_V1'||c.requestId!==a.requestId||c.sourceSha!==a.sourceSha||c.transitionOwnerSha256!==hash(bytes.transitionOwnerBytes)||c.snapshotSha256!==hash(bytes.snapshotBytes)||c.manifestSha256!==binding.installManifestSha256)return false;
   const times=[t.at,m.upgradedAt,c.at,j.at].map(Date.parse);if(times.some(x=>!Number.isFinite(x))||times.some((x,i)=>i>0&&x<times[i-1])||times[3]>Date.now())return false;
   const manifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:files.map(path=>({path,sha256:a.files[path]}))};
   const policy=m.independentCasPolicy;
   if(hash(bytes.installBytes)!==binding.installManifestSha256||m.approvedTargetSourceSha!==a.sourceSha||m.sha256!==binding.watchdogSourceSha256||m.sha256!==a.files['tools/runner-watchdog.mjs']||policy?.bundleManifestSha256!==binding.bundleManifestSha256||hash(JSON.stringify(manifest))!==binding.bundleManifestSha256||!isDeepStrictEqual(policy.bundleManifest,manifest)||policy.receiptPathAclSha256!==a.receiptPathAclSha256)return false;
   const auth=m.sharedOpsAuthManifest;
   const v2=a.sharedOpsAuthSchema==='ZGMINI_SHARED_OPS_AUTH_V2';
   if(v2||auth?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'){
    if(!v2||sharedAuthManifestPaths(auth)!==sharedOpsAuthFilesV2||hash(JSON.stringify(auth))!==m.sharedOpsAuthManifestSha256||auth.files.some(e=>!Object.hasOwn(a.files,e.path)||a.files[e.path]!==e.sha256))return false;
   }
   for(const path of [...files,'tools/runner-watchdog.mjs','watchdog-b/guardian-rotate.vbs',...(v2?sharedOpsAuthFilesV2:[])]){
    const raw=await readAuthenticatedSourceFile({repository:binding.repository,mainSha:g.mainSha,sourceSha:a.sourceSha,path});
    if(!Buffer.isBuffer(raw)||!hex(a.files[path],64)||hash(raw)!==a.files[path])return false;
   }
   const again=await readAuthenticatedGeneration(binding);
   return again?.requestId===g.requestId&&again.mainSha===g.mainSha&&keys.every(k=>Buffer.isBuffer(again[k])&&again[k].equals(bytes[k]));
  }catch{return false;}
 };
}
