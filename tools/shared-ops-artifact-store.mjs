import {createHash} from 'node:crypto';
import {createArtifactAuthority} from './shared-ops-artifact-authority.mjs';
import {createArtifactTransport,extractSingle} from './shared-ops-artifact-transport.mjs';
import {encodeComparisonEvidence,recoverComparisonEvidence} from './shared-ops-comparison-evidence.mjs';
export function createArtifactEvidenceStore({token,repository,repositoryId,workflowId,workflowPath,verifySource,listCandidates,writeEvidence,fetchImpl=fetch}={}){
 const key=input=>createHash('sha256').update(JSON.stringify([input.repository,input.installed,input.main])).digest('hex');
 const transport=createArtifactTransport({token,repository,fetchImpl});
 const authority=createArtifactAuthority({repository,repositoryId,workflowId,workflowPath,...transport,extractSingle,verifySource});
 return {metrics:transport.metrics,async load(input){
 const ids=await (listCandidates??transport.listCandidates)(key(input));
 if(!Array.isArray(ids)||ids.length>16)return null;
 for(const artifactId of ids){
 const result=await recoverComparisonEvidence({...input,artifactId,authority:async id=>authority(id,key(input))});
 if(result)return result;
 }
 return null;
 },async save(input,result){await writeEvidence(key(input),encodeComparisonEvidence({...input,result}));}};
}
