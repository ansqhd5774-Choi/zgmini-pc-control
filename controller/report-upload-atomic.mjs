import {createHash} from 'node:crypto';
import {assembleReportParts} from './report-upload-verified.mjs';


function verifyAtomicRemoteFile(response,bytes){
 if(response?.status!==200)return false;
 const data=response.data;
 if(data?.type!=='file'||data?.encoding!=='base64'||typeof data.content!=='string')
  throw uploadFailure('REPORT_REMOTE_INVALID');
 const encoded=data.content.replaceAll(String.fromCharCode(13),'').replaceAll(String.fromCharCode(10),'');
 if(!encoded||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))
  throw uploadFailure('REPORT_REMOTE_INVALID');
 const remote=Buffer.from(encoded,'base64');
 if(remote.toString('base64')!==encoded)throw uploadFailure('REPORT_REMOTE_INVALID');
 if(!remote.equals(bytes))throw uploadFailure('REPORT_REMOTE_CONTENT_CHANGED');
 return true;
}

function gitBlobSha(bytes){
 return createHash('sha1').update(Buffer.concat([
  Buffer.from('blob '+String(bytes.length)+String.fromCharCode(0),'utf8'),bytes
 ])).digest('hex');
}
function uploadFailure(code){return Object.assign(Error(code),{code});}

/**
 * Publish a fixed JSON/TXT report pair with one Git commit.
 * Main is updated using a non-force fast-forward ref update. If Main moves
 * while the tree is being prepared, rebuild on the new tip; never force-push.
 */
export async function uploadVerifiedReportPairAtomic({api,repository,runId,attempt,seat,json,txt,parts=[],
 wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),maxRefRetries=3}){
 const repoParts=typeof repository==='string'?repository.split('/') : [];
 const runText=String(runId??''),attemptText=String(attempt??'');
 const safePart=value=>typeof value==='string'&&/^[A-Za-z0-9_.-]+$/.test(value);
 if(repoParts.length!==2||!repoParts.every(safePart)||
    runText.length<1||runText.length>20||![...runText].every(c=>c>='0'&&c<='9')||
    attemptText.length<1||attemptText.length>3||![...attemptText].every(c=>c>='0'&&c<='9')||
    !['1','2','3','4','5','6'].includes(String(seat))||
    typeof json!=='string'||typeof txt!=='string'||!Array.isArray(parts)||parts.length>1024||parts.some(p=>typeof p!=='string'||Buffer.byteLength(p)>1048576)||
    !Number.isInteger(maxRefRetries)||maxRefRetries<1||maxRefRetries>5)
  throw uploadFailure('REPORT_GIT_ATOMIC_INPUT_INVALID');
 const base=`results/${runId}-${attempt}-seat-${seat}`;
 let envelope;try{envelope=JSON.parse(json);}catch{throw uploadFailure('REPORT_GIT_ATOMIC_INPUT_INVALID');}
 if(parts.length||envelope.reportTransfer?.status==='PAGED')assembleReportParts(envelope,parts);
 const entries=[['json',base+'.json',json],['txt',base+'.txt',txt]];
 for(let i=0;i<parts.length;i++)entries.push(['part',base+'.part-'+String(i+1).padStart(4,'0')+'.json',parts[i]]);
 const bytes=entries.map(([,file,contents])=>({file,bytes:Buffer.from(contents,'utf8')}));
 const readRef=async()=>{
  const r=await api('git/ref/heads/main');
  if(r.status!==200||!/^([a-f0-9]{40})$/.test(r.data?.object?.sha??''))throw uploadFailure('REPORT_GIT_REF_UNAVAILABLE');
  return r.data.object.sha;
 };
 const inspectExisting=async(ref)=>{
  const state=[];
  for(const item of bytes){
   const r=await api('contents/'+item.file+'?ref='+ref);
   if(r.status===404){state.push(false);continue;}
   if(r.status!==200||!verifyAtomicRemoteFile(r,item.bytes))throw uploadFailure('REPORT_REMOTE_CONTENT_CHANGED');
   state.push(true);
  }
  return state;
 };
 // Git blobs are content-addressed and immutable within this invocation.
 // Reuse only blobs whose create response matched the exact local byte hash.
 // Ref conflicts require a new base tree and commit, not another blob upload.
 let verifiedBlobs=null;
 const links=bytes.map(x=>`https://github.com/${repository}/blob/main/${x.file}`);
 for(let retry=0;retry<maxRefRetries;retry++){
  const parentSha=await readRef();
  const existing=await inspectExisting(parentSha);
  if(existing.every(Boolean)){
   return {links,
    commitSha:null,alreadyVerified:true,atomicCommitCreated:false,refRetries:retry};
  }
  const parent=await api('git/commits/'+parentSha);
  if(parent.status!==200||!/^([a-f0-9]{40})$/.test(parent.data?.tree?.sha??''))throw uploadFailure('REPORT_GIT_BASE_TREE_UNAVAILABLE');
  if(verifiedBlobs===null){
   const blobs=[];
   for(const item of bytes){
    const created=await api('git/blobs','POST',{content:item.bytes.toString('base64'),encoding:'base64'});
    const expected=gitBlobSha(item.bytes);
    if(created.status!==201||created.data?.sha!==expected)throw uploadFailure('REPORT_GIT_BLOB_CREATE_UNVERIFIED');
    blobs.push({path:item.file,mode:'100644',type:'blob',sha:expected});
   }
   verifiedBlobs=blobs;
  }
  const tree=await api('git/trees','POST',{base_tree:parent.data.tree.sha,tree:verifiedBlobs});
  if(tree?.status!==201||!/^([a-f0-9]{40})$/.test(tree.data?.sha??'')){
   const status=Number.isInteger(tree?.status)&&tree.status>=100&&tree.status<=599?tree.status:null;
   const reason=status===null?'RESPONSE_INVALID':status!==201?'HTTP_STATUS_UNEXPECTED':'TREE_SHA_INVALID';
   // Keep the original code and fail-closed behavior. Never log response bytes.
   throw Object.assign(uploadFailure('REPORT_GIT_TREE_CREATE_UNVERIFIED'),{
    diagnosticReason:reason,httpStatus:status});
  }
  const commit=await api('git/commits','POST',{message:`report: PC job ${runId}-${attempt} seat ${seat} (JSON+TXT)`,
   tree:tree.data.sha,parents:[parentSha]});
  if(commit.status!==201||!/^([a-f0-9]{40})$/.test(commit.data?.sha??''))throw uploadFailure('REPORT_GIT_COMMIT_CREATE_UNVERIFIED');
  const commitSha=commit.data.sha;
  let update;
  try{update=await api('git/refs/heads/main','PATCH',{sha:commitSha,force:false});}
  catch{
   // A timed-out ref update is ambiguous. Read the ref once; never retry a
   // write until the resulting branch state is known.
   const current=await readRef().catch(()=>null);
   if(current===commitSha)update={status:200,data:{object:{sha:commitSha}}};
   else if(current){
    // Main may already have advanced again. Exact bytes at an immutable
    // observed tip prove delivery, not that our ambiguous PATCH succeeded.
    // Never retry the PATCH or attribute an unproved commit to this request.
    let delivered=false;
    try{delivered=(await inspectExisting(current)).every(Boolean);}
    catch(error){
     if(error?.code==='REPORT_REMOTE_CONTENT_CHANGED')throw error;
    }
    if(delivered)return {links,commitSha:null,alreadyVerified:true,
     atomicCommitCreated:false,refRetries:retry};
    throw uploadFailure('REPORT_GIT_REF_OUTCOME_UNKNOWN');
   }else throw uploadFailure('REPORT_GIT_REF_OUTCOME_UNKNOWN');
  }
  if([409,422].includes(update.status)){
   if(retry+1<maxRefRetries){await wait(100*(retry+1));continue;}
   throw uploadFailure('REPORT_GIT_REF_CONFLICT');
  }
  if(update.status!==200||update.data?.object?.sha!==commitSha)throw uploadFailure('REPORT_GIT_REF_UPDATE_UNVERIFIED');
  // Verify both immutable paths at the exact commit that advanced Main.
  for(const item of bytes){
   const r=await api('contents/'+item.file+'?ref='+commitSha);
   if(r.status!==200||!verifyAtomicRemoteFile(r,item.bytes))throw uploadFailure('REPORT_GIT_ATOMIC_READBACK_FAILED');
  }
  return {links,
   commitSha,alreadyVerified:false,atomicCommitCreated:true,refRetries:retry};
 }
 throw uploadFailure('REPORT_GIT_REF_CONFLICT');
}

