import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const valid=r=>Number.isSafeInteger(r?.stored_at)&&r.stored_at>0&&typeof r.body==='string'&&Buffer.byteLength(r.body)<=2000000;
export function compareMarketRegimeStorage(before,remote,after,target='marketRegime'){
 const out={status:'STATE_UNKNOWN',code:'MARKET_STORAGE_MISSING',providerCalls:0,d1Writes:0,operationalWrites:0};
 if(!valid(before?.current)||!valid(after?.current)||!valid(remote)||!before.resultHash||!after.resultHash)return out;
 const a=before.current,b=after.current;
 if(a.stored_at!==b.stored_at||hash(a.body)!==hash(b.body)||before.resultHash!==after.resultHash)return {...out,code:'MARKET_STORAGE_GENERATION_CHANGED'};
 if(a.stored_at!==remote.stored_at)return {...out,code:'MARKET_STORAGE_GENERATION_MISMATCH'};
 let body;try{body=JSON.parse(a.body);}catch{return {...out,code:'MARKET_STORAGE_INVALID_JSON'};}
 if(target==='rates'){
 const domains=Array.isArray(body?.domains)?body.domains.filter(d=>d?.id==='rates'):[];
 if(body?.status!=='SUCCESS'||domains.length!==1||domains[0].status!=='READY'||domains[0].modelVersion!=='RATE_R3')return {...out,code:'MARKET_REGIME_NOT_READY'};
 }else if(target!=='marketRegime'||body?.marketRegime?.status!=='READY'||body.marketRegime.current?.date!==body.asOfDate)return {...out,code:'MARKET_REGIME_NOT_READY'};
 const sqliteSha256=hash(a.body),jsonSha256=before.resultHash,d1Sha256=hash(remote.body);
 const match=sqliteSha256===jsonSha256&&sqliteSha256===d1Sha256;
 return {...out,status:match?'PASS':'FAIL',code:match?'MARKET_STORAGE_MATCHED':'MARKET_STORAGE_HASH_MISMATCH',storedAt:a.stored_at,sqliteSha256,jsonSha256,d1Sha256};
}
