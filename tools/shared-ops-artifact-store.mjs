import {createArtifactAuthority} from './shared-ops-artifact-authority.mjs';
import {createArtifactTransport,extractSingle} from './shared-ops-artifact-transport.mjs';
import {encodeComparisonEvidence,recoverComparisonEvidence} from './shared-ops-comparison-evidence.mjs';
export function createArtifactEvidenceStore({token,repository,repositoryId,workflowId,workflowPath,verifySource,listCandidates,writeEvidence,fetchImpl=fetch}={}){
 const transport=createArtifactTransport({token,repository,fetchImpl});
 const authority=createArtifactAuthority({repository,repositoryId,workflowId,workflowPath,...transport,extractSingle,verifySource});
 return {async load(input){
 const ids=await (listCandidates??transport.listCandidates)(input);
 if(!Array.isArray(ids)||ids.length>16)return null;
 for(const artifactId of ids){
 const result=await recoverComparisonEvidence({...input,artifactId,authority});
 if(result)return result;
 }
 return null;
 },async save(input,result){await writeEvidence(input,encodeComparisonEvidence({...input,result}));}};
}
