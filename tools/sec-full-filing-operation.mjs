import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createHash} from 'node:crypto';
const need=(v,c)=>{if(!v)throw Error(c)};
const sha=v=>createHash('sha256').update(v).digest('hex');
export function validateFullFilingRequest(r,approvedSourceSha){
 const keys=['schema','requestId','sourceSha','planSha256','requests','maxRequests'];
 need(r&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&r.schema==='ZGMINI_SEC_FULL_FILING_COLLECTION_V1','FULL_FILING_REQUEST_INVALID');
 need(/^[a-f0-9]{40}$/.test(approvedSourceSha)&&r.sourceSha===approvedSourceSha&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId),'FULL_FILING_PIN_INVALID');
 need(Array.isArray(r.requests)&&r.requests.length>0&&r.requests.length<=1000&&Number.isInteger(r.maxRequests)&&r.maxRequests>=1&&r.maxRequests<=100,'FULL_FILING_SCOPE_INVALID');
 need(sha(JSON.stringify(r.requests))===r.planSha256,'FULL_FILING_PLAN_HASH_MISMATCH');
 const seen=new Set();
 for(const row of r.requests){
  need(row&&/^\d{10}$/.test(row.cik)&&/^\d{10}-\d{2}-\d{6}$/.test(row.accession),'FULL_FILING_ID_INVALID');
  const url='https://www.sec.gov/Archives/edgar/data/'+Number(row.cik)+'/'+row.accession.replaceAll('-','')+'/'+row.accession+'.txt';
  need(row.url===url&&!seen.has(url),'FULL_FILING_URL_INVALID');seen.add(url);
  need(Number.isFinite(Date.parse(row.acceptedAt))&&Array.isArray(row.cutoffs)&&row.cutoffs.length>0&&row.cutoffs.every(c=>Number.isFinite(Date.parse(c))&&Date.parse(c)>=Date.parse(row.acceptedAt)),'FULL_FILING_PIT_INVALID');
 }
 return structuredClone(r);
}
export function fullFilingTransport(request,approvedSourceSha,fetchImpl=globalThis.fetch){
 const r=validateFullFilingRequest(request,approvedSourceSha),allowed=new Set(r.requests.map(x=>x.url)),seen=new Set();let calls=0;
 return async(input,init={})=>{
 const url=typeof input==='string'?input:input instanceof URL?input.href:null;
 need(allowed.has(url)&&!seen.has(url)&&calls<r.maxRequests&&String(init.method??'GET').toUpperCase()==='GET'&&!init.body,'FULL_FILING_TRANSPORT_DENIED');
 seen.add(url);calls++;
 return fetchImpl(url,{...init,method:'GET',redirect:'manual',signal:AbortSignal.any([...(init.signal?[init.signal]:[]),AbortSignal.timeout(30000)])});
 };
}

 // Internal adapter only: authenticated receiver must supply trusted context and pinned loader.
export async function runFixedFullFilingCollection(request,{approvedSourceSha,context,loadPinnedAcquire,fetchImpl=globalThis.fetch}={}){
 const r=validateFullFilingRequest(request,approvedSourceSha);
 const {identityCollectionContext}=await import('./independent-cas-operation-handlers.mjs');
 const ctx=identityCollectionContext(context);
 need(typeof loadPinnedAcquire==='function','FULL_FILING_SOURCE_LOADER_UNAVAILABLE');
 const acquire=await loadPinnedAcquire({sourceSha:r.sourceSha,entry:'scripts/research/2784-sec-full-filing.mjs',exportName:'runApprovedFullFilingCollection'});
 need(typeof acquire==='function','FULL_FILING_SOURCE_UNVERIFIED');
 const transport=fullFilingTransport(r,approvedSourceSha,fetchImpl);
 const result=await acquire({base:ctx.workspace,requests:r.requests,expectedPlanSha256:r.planSha256,maxRequests:r.maxRequests,userAgent:context.userAgent},{transport});
 need(result&&Number.isSafeInteger(result.completed)&&result.completed>=0&&result.completed<=r.requests.length&&result.publicationAllowed===false&&result.replayEligible===false,'FULL_FILING_RESULT_INVALID');
 return {requestId:r.requestId,sourceSha:r.sourceSha,planSha256:r.planSha256,completed:result.completed,total:r.requests.length,calls:result.calls,publicationAllowed:false,replayEligible:false};
}

export function authenticateFullFilingIssue(issue,approvedSourceSha){
 need(issue?.state==='open'&&!issue.pull_request&&issue.title==='pc-sec-full-filing-collection'&&Number.isSafeInteger(issue.number)&&issue.number>0&&issue.user?.id===327938088&&issue.user.login==='ansqhd5774-Choi'&&issue.labels?.some(x=>x.name==='pc-independent'),'FULL_FILING_ISSUE_UNVERIFIED');
 return validateFullFilingRequest(JSON.parse(issue.body),approvedSourceSha);
}

export async function pollFullFilingIssue(issue,{approvedSourceSha,receipts,startFixedWorker,now=Date.now}={}){
 const r=authenticateFullFilingIssue(issue,approvedSourceSha);
 const st=fs.lstatSync(receipts);need(path.isAbsolute(receipts)&&st.isDirectory()&&!st.isSymbolicLink()&&path.relative(receipts,fs.realpathSync.native(receipts))==='','FULL_FILING_RECEIPT_ROOT_INVALID');
 const claimFile=path.join(receipts,'full-filing-'+r.requestId+'.json'),output=path.join(receipts,'full-filing-result-'+r.requestId+'.json'),bodyDigest=sha(issue.body);
 const read=p=>{const s=fs.lstatSync(p);need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<=1048576,'FULL_FILING_STATE_INVALID');return JSON.parse(fs.readFileSync(p,'utf8'))};
 if(fs.existsSync(claimFile)){
 const claim=read(claimFile);need(claim.issueNumber===issue.number&&claim.bodyDigest===bodyDigest&&claim.sourceSha===r.sourceSha&&claim.requestId===r.requestId,'FULL_FILING_CLAIM_MISMATCH');
 if(!fs.existsSync(output))return {status:now()-claim.startedAt<7200000?'QUEUED':'UNKNOWN'};
 const result=read(output);need(result.nonce===claim.nonce&&result.bodyDigest===bodyDigest&&result.issueNumber===issue.number&&result.sourceSha===r.sourceSha&&result.requestId===r.requestId&&result.planSha256===r.planSha256&&result.publicationAllowed===false&&result.replayEligible===false,'FULL_FILING_RESULT_INVALID');
 return {status:result.completed===r.requests.length?'PASS':'PARTIAL',result,resultSha256:sha(fs.readFileSync(output))};
 }
 need(typeof startFixedWorker==='function','FULL_FILING_WORKER_UNAVAILABLE');
 const claim={requestId:r.requestId,sourceSha:r.sourceSha,issueNumber:issue.number,bodyDigest,nonce:randomUUID(),startedAt:now()};
 const fd=fs.openSync(claimFile,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(claim));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 try{await startFixedWorker({request:r,claim,output})}catch{return {status:'UNKNOWN'}}
 return {status:'QUEUED'};
}

export async function executeClaimedFullFilingWorker({request,claim,output,approvedSourceSha,context,loadPinnedAcquire,fetchImpl}={}){
 const r=validateFullFilingRequest(request,approvedSourceSha);
 need(claim?.requestId===r.requestId&&claim.sourceSha===r.sourceSha&&/^[a-f0-9]{64}$/.test(claim.bodyDigest)&&/^[a-f0-9-]{36}$/.test(claim.nonce)&&Number.isSafeInteger(claim.issueNumber),'FULL_FILING_CLAIM_INVALID');
 need(path.isAbsolute(output)&&path.basename(output)==='full-filing-result-'+r.requestId+'.json'&&!fs.existsSync(output),'FULL_FILING_OUTPUT_INVALID');
 const claimPath=path.join(path.dirname(output),'full-filing-'+r.requestId+'.json');
 const st=fs.lstatSync(claimPath);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=8192&&JSON.stringify(JSON.parse(fs.readFileSync(claimPath,'utf8')))===JSON.stringify(claim),'FULL_FILING_CLAIM_MISMATCH');
 const result=await runFixedFullFilingCollection(r,{approvedSourceSha,context,loadPinnedAcquire,fetchImpl});
 const terminal={...result,issueNumber:claim.issueNumber,bodyDigest:claim.bodyDigest,nonce:claim.nonce};
 const tmp=output+'.'+claim.nonce+'.tmp',fd=fs.openSync(tmp,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(terminal));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 fs.linkSync(tmp,output);fs.unlinkSync(tmp);
 return {resultSha256:sha(fs.readFileSync(output)),completed:terminal.completed,total:terminal.total};
}

export function deliverFullFilingResult({receipts,issue,approvedSourceSha,resultSha256,api}){
 try{
 const r=authenticateFullFilingIssue(issue,approvedSourceSha),file=path.join(receipts,'full-filing-result-'+r.requestId+'.json'),st=fs.lstatSync(file);
 need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=1048576,'FULL_FILING_RESULT_INVALID');
 const bytes=fs.readFileSync(file),v=JSON.parse(bytes);
 need(sha(bytes)===resultSha256&&v.requestId===r.requestId&&v.sourceSha===r.sourceSha&&v.issueNumber===issue.number&&v.bodyDigest===sha(issue.body)&&v.planSha256===r.planSha256&&v.publicationAllowed===false,'FULL_FILING_RESULT_INVALID');
 const repository='ansqhd5774-Choi/zgmini-private-results',repo=api('repos/'+repository);
 need(repo?.id===1483026037&&repo.private===true&&repo.visibility==='private'&&repo.owner?.id===327938088&&repo.full_name===repository&&repo.permissions?.push===true,'PRIVATE_RESEARCH_DESTINATION_UNVERIFIED');
 const relative='full-filing/'+issue.number+'/'+resultSha256+'.json',endpoint='repos/'+repository+'/contents/'+relative,blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
 let prior;try{prior=api(endpoint)}catch(e){if(e.status!==404)throw e}
 if(!prior)api(endpoint,{method:'PUT',body:{message:'chore: deliver full filing receipt #'+issue.number,content:bytes.toString('base64')}});
 const observed=api(endpoint);need(observed?.type==='file'&&observed.sha===blob&&observed.size===bytes.length,'PRIVATE_RESEARCH_RESULT_CONFLICT');
 return {status:'DELIVERED',repository,path:relative,resultSha256,blobSha:blob};
 }catch{return {status:'PENDING',code:'FULL_FILING_PRIVATE_DELIVERY_PENDING'}}
}

export async function stageFullFilingSource({sourceRoot,approvedSourceSha,readJson}){
 need(/^[a-f0-9]{40}$/.test(approvedSourceSha)&&typeof readJson==='function','FULL_FILING_SOURCE_PIN_INVALID');
 const {stageIndependentResearchSource}=await import('./independent-cas-operation-handlers.mjs');
 const entry='scripts/research/2784-sec-full-filing.mjs';
 const manifest=await stageIndependentResearchSource({schema:'ZGMINI_INDEPENDENT_RESEARCH_V1',requestId:'pc-2784-full-filing-source',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:approvedSourceSha,entry,exportName:'runApprovedFullFilingCollection',args:[],readPaths:[],packages:[],timeoutSeconds:600,checks:[]},sourceRoot,readJson);
 need(manifest.sourceSha===approvedSourceSha&&manifest.files.some(f=>f.path===entry),'FULL_FILING_SOURCE_UNVERIFIED');
 for(const f of manifest.files){const file=path.join(sourceRoot,f.path),st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&path.relative(file,fs.realpathSync.native(file))===''&&sha(fs.readFileSync(file))===f.sha256,'FULL_FILING_SOURCE_UNVERIFIED')}
 return manifest;
}
