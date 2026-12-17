// #2211 isolated readback contract. No credentials, network or writes here.
import {createHash} from 'node:crypto';
export const KEYS=Object.freeze(['market-calendar:earnings-taxonomy-2026-11-public','market-calendar:earnings-taxonomy-sec-public']);
const SQL='SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?';
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const valid=r=>typeof r?.body==='string'&&Buffer.byteLength(r.body)<=2000000&&Number.isSafeInteger(r.stored_at)&&r.stored_at>0;
export async function inspectTaxonomyParity({query,localRows}={}){
 const results=[];
 for(const key of KEYS){
  const item={key,status:'UNVERIFIED'};
  try{
   if(typeof query!=='function'||!Array.isArray(localRows))throw Error('INVALID_ARGUMENTS');
   const local=localRows.filter(r=>r?.feed_key===key);
   if(local.length!==1){item.status=local.length?'AMBIGUOUS_LOCAL':'MISSING_LOCAL';}
   else if(!valid(local[0]))item.status='INVALID_LOCAL';
   else{
    const remote=await query(SQL,[key]);
    if(!Array.isArray(remote))item.status='QUERY_FAILED';
    else if(remote.length!==1)item.status=remote.length?'AMBIGUOUS_REMOTE':'MISSING_REMOTE';
    else if(!valid(remote[0]))item.status='INVALID_REMOTE';
    else{
     const a=local[0],b=remote[0];
     Object.assign(item,{status:a.body===b.body&&a.stored_at===b.stored_at?'MATCHED':'NOT_MATCHED',localSha256:hash(a.body),d1Sha256:hash(b.body),localStoredAt:a.stored_at,d1StoredAt:b.stored_at});
    }
   }
  }catch{item.status='QUERY_FAILED';}
  results.push(item);
 }
 return {status:results.every(r=>r.status==='MATCHED')?'PASS':'STATE_UNKNOWN',results,operationalWrites:0,d1Writes:0};
}
