import {createHash} from 'node:crypto';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=b=>createHash('sha256').update(b).digest('hex');
export function encodeComparisonEvidence({repository,installed,main,result}){
 if(!valid({repository,installed,main,result}))throw Error('COMPARISON_EVIDENCE_INVALID');
 return Buffer.from(JSON.stringify({schema:'ZGMINI_COMPARISON_EVIDENCE_V1',repository,installed,main,result}));
}
function valid({repository,installed,main,result:r}){
 return typeof repository==='string'&&repository.length>0&&sha(installed)&&sha(main)&&installed!==main&&r?.identity==='DIFFERENT'&&r.lineage==='MAIN_AHEAD'&&Number.isSafeInteger(r.pendingCommits)&&r.pendingCommits>0&&r.pendingCommits<=5000&&Array.isArray(r.changedFiles)&&r.changedFiles.length<=200000&&r.changedFiles.every(x=>typeof x==='string'&&x.length>0)&&new Set(r.changedFiles).size===r.changedFiles.length;
}
// Authority must independently authenticate the originating run and archive,
// and extract bytes from that exact archive. Never accept self-attested metadata.
export async function recoverComparisonEvidence({repository,installed,main,artifactId,authority,now=Date.now()}={}){
 try{
 if(!Number.isSafeInteger(artifactId)||artifactId<1||typeof authority!=='function')return null;
 const a=await authority(artifactId);
 if(a?.authenticated!==true||a.artifactId!==artifactId||a.expired!==false||!Number.isFinite(Date.parse(a.expiresAt))||Date.parse(a.expiresAt)<=now||!Buffer.isBuffer(a.bytes)||a.bytes.length>16777216||digest(a.bytes)!==a.evidenceSha256)return null;
 const e=JSON.parse(a.bytes.toString('utf8'));
 if(e.schema!=='ZGMINI_COMPARISON_EVIDENCE_V1'||e.repository!==repository||e.installed!==installed||e.main!==main||!valid(e))return null;
 return structuredClone(e.result);
 }catch{return null;}
}
