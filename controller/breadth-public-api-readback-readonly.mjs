import {createHash} from 'node:crypto';
const API_URL='https://zgmini.kr/api/market-score';
const MAX_BODY=2_000_000;
const sha=b=>createHash('sha256').update(b).digest('hex');
async function fetchPublic(fetcher=fetch){
 try{
  const response=await fetcher(API_URL,{method:'GET',redirect:'error',
   headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)});
  const httpStatus=response.status,storedAtHeader=response.headers.get('x-market-snapshot-at');
  if(!response.ok||!response.body||Number(response.headers.get('content-length')??'0')>MAX_BODY)
   return {httpStatus,body:null,bodyHash:null,storedAt:storedAtHeader};
  const reader=response.body.getReader(),parts=[];let n=0;
  try{while(n<=MAX_BODY){const {done,value}=await reader.read();if(done)break;
   n+=value.byteLength;if(n>MAX_BODY)break;parts.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  if(n>MAX_BODY)return {httpStatus,body:null,bodyHash:null,storedAt:storedAtHeader};
  const raw=Buffer.concat(parts);let body=null;try{body=JSON.parse(raw.toString('utf8'));}catch{}
  return {httpStatus,body,bodyHash:sha(raw),storedAt:storedAtHeader};
 }catch{return {httpStatus:null,body:null,bodyHash:null,storedAt:null};}
}

const day=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export async function inspectBreadthPublicReadback({fetcher=fetch}={}){
 const a=await fetchPublic(fetcher);
 const b=a.body;
 const rows=Array.isArray(b?.domains)?b.domains.filter(d=>d?.id==='breadth'):[];
 const d=rows[0];
 const obs=d?.observationDate??d?.indicators?.[0]?.observationDate;
 const valid=a.httpStatus===200&&b?.status==='SUCCESS'&&day(b.asOfDate)&&rows.length===1&&d.status==='READY'&&day(d.asOfDate)&&day(obs)&&obs<=d.asOfDate&&d.asOfDate<=b.asOfDate&&typeof d.score==='number'&&Number.isFinite(d.score)&&d.score>=0&&d.score<=100&&Array.isArray(d.indicators)&&d.indicators.length===4&&d.indicators.every(x=>x.observationDate===obs);
 return {status:valid?'PASS':'STATE_UNKNOWN',code:valid?'BREADTH_PUBLIC_DATE_VERIFIED':'BREADTH_PUBLIC_DATE_UNVERIFIED',httpStatus:a.httpStatus,bodyHash:a.bodyHash,storedAt:a.storedAt,asOfDate:valid?b.asOfDate:null,breadth:valid?{asOfDate:d.asOfDate,observationDate:obs,status:d.status,score:d.score,freshness:d.freshness??null,updatedAt:d.updatedAt??null}:null,operationalWrites:0,d1Writes:0,providerCalls:0};
}
