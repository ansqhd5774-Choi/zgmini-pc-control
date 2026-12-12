// #6876 research-only preflight. Does not grant authority or perform I/O.
import {createHash} from 'node:crypto';
import {TARGET} from '../contract.mjs';
import {R17_VBS_CHAIN} from '../../controller/task-vbs-chain.mjs';
export const V3_SHA256='894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3';
const digest=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const result=(code,eligible=false)=>({code,eligible,executionAuthorized:false,operationalWrites:0});
export function assessArchiveSuccessor({manifest:m,before,after,observation:o}={}){
 if(!exact(m,['schema','target','beforeSha256','afterSha256','taskSha256','entrySha256','wrapperSha256','innerWrapperSha256','legacyPreserved','historyPreserved','invocationBindingReviewed']))return result('MANIFEST_FIELDS');
 if(m.schema!=='ZGMINI_ARCHIVE_RETIREMENT_RESEARCH_V1'||m.target!==TARGET||m.beforeSha256!==V3_SHA256||!hash(m.afterSha256)||m.afterSha256===m.beforeSha256||!hash(m.taskSha256)||!hash(m.entrySha256)||m.wrapperSha256!==R17_VBS_CHAIN[0].sha256||m.innerWrapperSha256!==R17_VBS_CHAIN[1].sha256||m.legacyPreserved!==true||m.historyPreserved!==true||m.invocationBindingReviewed!==true)return result('MANIFEST_SCOPE');
 if(!Buffer.isBuffer(before)||!Buffer.isBuffer(after)||!after.length||after.length>131072||digest(before)!==m.beforeSha256||digest(after)!==m.afterSha256)return result('BYTE_MISMATCH');
 if(!exact(o,['target','regularFile','realPathMatches','beforeSha256','taskSha256','entrySha256','wrapperSha256','innerWrapperSha256','active','sharedInstallLockOwned']))return result('OBSERVATION_FIELDS');
 if(o.target!==TARGET||o.regularFile!==true||o.realPathMatches!==true||o.active!==false||o.sharedInstallLockOwned!==true||['beforeSha256','taskSha256','entrySha256','wrapperSha256','innerWrapperSha256'].some(k=>o[k]!==m[k]))return result('OBSERVATION_SCOPE');
 return result('RESEARCH_PREFLIGHT_ONLY',true);
}
