import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
// The caller must supply independently authenticated, exact delivery bytes.
// Never infer origin from an upload status, commit message or author alone.
export function createMaintenanceOriginReader({token,repositories,fetchImpl=fetch,readAuthenticatedDelivery}={}){
 if(typeof readAuthenticatedDelivery!=='function')throw Error('DELIVERY_AUTHORITY_REQUIRED');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 const get=async(p,q)=>reader.get(repo,p,q);
 const pin=async()=>{
  const {data:r}=await get('');
  if(r.id!==1442936296||r.owner?.id!==327938088||r.full_name!==repo||r.default_branch!=='main')throw Error('ORIGIN_REPOSITORY');
  const {data:f}=await get('git/ref/heads/main');
  if(f.ref!=='refs/heads/main'||f.object?.type!=='commit'||!sha(f.object.sha))throw Error('ORIGIN_MAIN');
  return f.object.sha;
 };
 return Object.freeze({async read(candidate){
  try{
   const id=candidate?.requestId;
   if(typeof id!=='string'||!/^(?:pc-(?:update-)?)?[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)||!Number.isSafeInteger(candidate.issueNumber)||candidate.issueNumber<1||!hash(candidate.bodyDigest))return null;
   const a=await readAuthenticatedDelivery(candidate);
   if(a?.authenticated!==true||a.requestId!==id||a.issueNumber!==candidate.issueNumber||a.bodyDigest!==candidate.bodyDigest||!hash(a.ledgerSha256)||![0,1].includes(a.revision)||!Buffer.isBuffer(a.bytes)||a.bytes.length<1||a.bytes.length>1048576)return null;
   const expected=Buffer.from(a.bytes),main=await pin(),path='results/maintenance-'+id+(a.revision?'-continuation-1':'')+'.json';
   const current=await reader.file(repo,path,main);
   if(!current.bytes.equals(expected)||blob(expected)!==current.blobSha)return null;
   // A single path-history entry is deliberately conservative: modified,
   // recreated, paginated or ambiguous histories are not accepted.
   const history=await get('commits',{sha:main,path,per_page:100});
   if(history.link||!Array.isArray(history.data)||history.data.length!==1||!sha(history.data[0]?.sha))return null;
   const revision=history.data[0].sha;
   const c=await get('commits/'+revision,{per_page:100});
   if(c.link||c.data.sha!==revision||c.data.parents?.length!==1||!sha(c.data.parents[0].sha)||!Array.isArray(c.data.files)||c.data.files.length!==1)return null;
   const file=c.data.files[0];
   if(file.filename!==path||file.status!=='added'||file.sha!==current.blobSha)return null;
   const ancestry=await get('compare/'+revision+'...'+main);
   if(!['ahead','identical'].includes(ancestry.data.status)||ancestry.data.merge_base_commit?.sha!==revision)return null;
   const original=await reader.file(repo,path,revision);
   if(original.blobSha!==current.blobSha||!original.bytes.equals(expected))return null;
   const z=await readAuthenticatedDelivery(candidate);
   if(z?.authenticated!==true||z.requestId!==id||z.issueNumber!==candidate.issueNumber||z.bodyDigest!==candidate.bodyDigest||z.ledgerSha256!==a.ledgerSha256||z.revision!==a.revision||!Buffer.isBuffer(z.bytes)||!z.bytes.equals(expected)||await pin()!==main)return null;
   return Object.freeze({repository:repo,requestId:id,issueNumber:candidate.issueNumber,revision,resultSha256:digest(expected),continuation:a.revision===1,ledgerSha256:a.ledgerSha256,mainSha:main});
  }catch{return null;}
 }});
}
