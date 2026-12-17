import {createHash} from 'node:crypto';
export const TAXONOMY_KEYS=Object.freeze(['market-calendar:earnings-taxonomy-2026-11-public','market-calendar:earnings-taxonomy-sec-public']);
const SQL='SELECT body, stored_at FROM market_public_snapshots_v1 WHERE snapshot_key = ?';
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const valid=r=>typeof r?.body==='string'&&Number.isSafeInteger(r.stored_at)&&r.stored_at>0;
export async function inspectTaxonomyParity({query,localRows}={}){
 if(typeof query!=='function'||!Array.isArray(localRows))return {status:'STATE_UNKNOWN',code:'INVALID_ARGUMENTS',results:[]};
 const results=[];
 for(const key of TAXONOMY_KEYS){
  const local=localRows.filter(r=>r?.feed_key===key);
  const item={key,status:'QUERY_FAILED'};
  try{
   const remote=await query(SQL,[key]);
   if(!Array.isArray(remote))item.status='QUERY_FAILED';
   else if(local.length>1||remote.length>1)item.status='AMBIGUOUS';
   else if(local.length!==1||remote.length!==1)item.status='MISSING';
   else if(!valid(local[0])||!valid(remote[0]))item.status='INVALID';
   else Object.assign(item,{status:local[0].body===remote[0].body&&local[0].stored_at===remote[0].stored_at?'MATCHED':'NOT_MATCHED',localSha256:hash(local[0].body),d1Sha256:hash(remote[0].body),localStoredAt:local[0].stored_at,d1StoredAt:remote[0].stored_at});
  }catch{}
  results.push(item);
 }
 return {status:results.every(r=>r.status==='MATCHED')?'PASS':'STATE_UNKNOWN',results};
}
