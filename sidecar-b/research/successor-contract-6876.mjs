// Research-only structural validation. No IO, approval or installation authority.
import {createHash} from 'node:crypto';
import {V3} from './v3-preimage-6876.mjs';
export const SCHEMA='ZGMINI_ARCHIVE_SUCCESSOR_6876_DRAFT_V1';
export const TARGET=String.raw`E:\ZGmini\data\pc-writer\archive-sidecar-r7\archive-run.mjs`;
const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const fields=['schema','requestId','target','beforeSha256','afterSha256','rollbackSha256','approvedSourceSha','installedHead','installedConfigSource','taskDefinitionSha256','wrapperSha256','expiresAtMs','runCount','allowProviderCalls','allowDbChanges','allowD1Writes','allowTaskChanges'];
const deny=()=>({status:'BLOCKED',effectAuthorized:false});
export function projectSuccessor(m,bytes,nowMs){
 if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==fields.length||!fields.every(k=>Object.hasOwn(m,k)))return deny();
 if(m.schema!==SCHEMA||m.target!==TARGET||typeof m.requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(m.requestId)||m.beforeSha256!==V3||m.rollbackSha256!==V3||!hex(m.afterSha256,64)||m.afterSha256===V3||!hex(m.approvedSourceSha,40)||!hex(m.installedHead,40)||m.installedHead!==m.installedConfigSource||!hex(m.taskDefinitionSha256,64)||!hex(m.wrapperSha256,64)||!Number.isSafeInteger(nowMs)||nowMs<0||!Number.isSafeInteger(m.expiresAtMs)||m.expiresAtMs<=nowMs||m.runCount!==1||!['allowProviderCalls','allowDbChanges','allowD1Writes','allowTaskChanges'].every(k=>m[k]===false))return deny();
 if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>131072||createHash('sha256').update(bytes).digest('hex')!==m.afterSha256)return deny();
 return {status:'STRUCTURE_MATCH_ONLY',effectAuthorized:false};
}
