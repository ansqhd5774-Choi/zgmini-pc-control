// Research only: no receiver, filesystem or installation authority.
export const V3='894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3';
const hex40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hex64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function projectV3Preimage(raw){
 const valid=raw&&hex40(raw.head)&&raw.head===raw.configSource&&
 raw.clean===true&&raw.targetSha256===V3&&
 hex64(raw.taskDefinitionSha256)&&hex64(raw.wrapperSha256);
 return valid?{status:'OBSERVED_V3',head:raw.head,configSource:raw.configSource,
 beforeSha256:V3,taskDefinitionSha256:raw.taskDefinitionSha256,
 wrapperSha256:raw.wrapperSha256,effectAuthorized:false}:
 {status:'STATE_UNKNOWN',effectAuthorized:false};
}
