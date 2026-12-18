import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const repository='ansqhd5774-Choi/zgmini-pc-control',ownerId=327938088;
const chunkSize=4500,maxBytes=32*1024*1024;
const need=(ok,code)=>{if(!ok)throw Error(code);};
export function createOperationEvidenceReader({token,repositories,fetchImpl=fetch,verifyOrigin,maxPages=100}={}){
 need(typeof verifyOrigin==='function','EVIDENCE_AUTHORITY_REQUIRED');
 need(Number.isSafeInteger(maxPages)&&maxPages>=1&&maxPages<=100,'EVIDENCE_PAGE_LIMIT');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 return Object.freeze({async read({issueNumber,ref}={}){
  need(Number.isSafeInteger(issueNumber)&&issueNumber>0&&/^[a-f0-9]{64}$/.test(ref?.sha256??'')&&Number.isSafeInteger(ref.bytes)&&ref.bytes>=6000&&ref.bytes<=maxBytes,'EVIDENCE_IDENTITY');
  const count=Math.ceil(ref.bytes/chunkSize),prefix='zgmini-operation-evidence:'+issueNumber+':'+ref.sha256+':';
  need(await verifyOrigin({repository,issueNumber,sha256:ref.sha256,bytes:ref.bytes})===true,'EVIDENCE_ORIGIN');
  const identity=await reader.repositoryIdentity(repository);
  need(identity.id===1442936296&&identity.private===false,'EVIDENCE_REPOSITORY');
  const parts=new Map(),seen=new Set();
  let complete=false;
  for(let page=1;page<=maxPages;page++){
   const {data,link}=await reader.get(repository,'issues/'+issueNumber+'/comments',{per_page:100,page});
   need(Array.isArray(data)&&data.length<=100,'EVIDENCE_PAGE');
   for(const comment of data){
    need(Number.isSafeInteger(comment?.id)&&comment.id>0&&!seen.has(comment.id),'EVIDENCE_PAGE_DRIFT');seen.add(comment.id);
    if(typeof comment.body!=='string'||!comment.body.startsWith('<!-- '+prefix))continue;
    need(comment.user?.id===ownerId,'EVIDENCE_AUTHOR');
    const match=/^<!-- ([^\n]+) -->\n```json\n([^\n]+)\n```$/.exec(comment.body);
    need(match,'EVIDENCE_FORMAT');
    const p=JSON.parse(match[2]);
    need(p?.schema==='ZGMINI_OPERATION_EVIDENCE_PART_V1'&&p.issueNumber===issueNumber&&p.count===count&&Number.isSafeInteger(p.index)&&p.index>=1&&p.index<=count&&match[1]===prefix+p.index&&p.fullSha256===ref.sha256&&p.encoding==='base64'&&typeof p.data==='string'&&p.data.length<=6000,'EVIDENCE_PART_BINDING');
    const bytes=Buffer.from(p.data,'base64'),length=p.index===count?ref.bytes-chunkSize*(count-1):chunkSize;
    need(bytes.toString('base64')===p.data&&bytes.length===length&&digest(bytes)===p.chunkSha256,'EVIDENCE_CHUNK_INTEGRITY');
    need(!parts.has(p.index),'EVIDENCE_DUPLICATE');parts.set(p.index,bytes);
   }
   const next=typeof link==='string'&&/;\s*rel="next"/.test(link);
   if(!next){need(data.length<100||link!==null,'EVIDENCE_PAGINATION_UNCERTAIN');complete=true;break;}
   need(data.length===100,'EVIDENCE_PAGE_DRIFT');
  }
  need(complete&&parts.size===count,'EVIDENCE_INCOMPLETE');
  const bytes=Buffer.concat(Array.from({length:count},(_,i)=>parts.get(i+1)));
  need(bytes.length===ref.bytes&&digest(bytes)===ref.sha256,'EVIDENCE_FULL_INTEGRITY');
  const evidence=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  need(evidence&&Object.hasOwn(evidence,'value')&&evidence.returnContract?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'&&['COMPLETE','INCOMPLETE'].includes(evidence.returnContract.status),'EVIDENCE_ENVELOPE');
  return {evidence,evidenceSha256:ref.sha256,transferVerified:true,evidenceComplete:evidence.returnContract.status==='COMPLETE'};
 }});
}
