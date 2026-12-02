// Admission contract only. Inputs must come from authenticated GitHub API,
// never from the issue body or an untrusted event projection.
import {classifyIndependentRequest} from './independent-cas-contract.mjs';
export function admitIndependentCas({repository,issue,readerVerified}={}){
 const denied={accepted:false,executionAuthorized:false};
 try{
  if(repository?.id!==1442936296||repository.full_name!=='ansqhd5774-Choi/zgmini-pc-control'||
     readerVerified!==true||issue?.user?.id!==327938088||
     issue.user.login!=='ansqhd5774-Choi'||issue.state!=='open'||
     issue.title!=='pc-independent-cas-readonly'||issue.pull_request||
     !Number.isSafeInteger(issue.number)||issue.number<1||
     typeof issue.body!=='string'||issue.body.length>2048)return denied;
  const request=JSON.parse(issue.body);
  const identity={ownerVerified:true,repositoryVerified:true,readerVerified:true};
  const classification=classifyIndependentRequest(request,identity);
  if(classification.class!=='A')return denied;
  return {accepted:true,issueNumber:issue.number,request,identity,classification,executionAuthorized:false};
 }catch{return denied;}
}
