import {createHash} from 'node:crypto';
import {projectControllerInventory} from './shared-ops-installation-collector.mjs';

const repository='ansqhd5774-Choi/zgmini-pc-control';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const digest=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');

// The trusted locator MUST authenticate the operating run and select its latest
// completed inventory. A GitHub artifact or a PASS result alone is not authority.
export function createOfficialControllerInventoryReader({reader,locate}={}){
 if(typeof reader?.repositorySnapshot!=='function'||typeof reader?.snapshotFile!=='function'||typeof locate!=='function')throw Error('CONTROLLER_INVENTORY_POLICY');
 return async function readControllerInventory({now,maxAgeMs,snapshot}={}){
  if(!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  try{
   const pinned=snapshot??await reader.repositorySnapshot(),pin=pinned?.[repository];
   if(!sha(pin))return null;
   const ref=await locate({repository,snapshot:pinned,now,maxAgeMs});
   if(ref?.historicalOnly===true||ref?.authenticated!==true||ref.publicationAllowed!==true||ref.latestVerified!==true||ref.role!=='operating'||ref.revision!==pin||!iso(ref.observedAt)||Date.parse(ref.observedAt)>Date.parse(now)||Date.parse(now)-Date.parse(ref.observedAt)>maxAgeMs)return null;
   if(!/^results\/pc-process-inventory-[A-Za-z0-9_-]+-1-operating\.json$/.test(ref.path??''))return null;
   const file=await reader.snapshotFile(pinned,repository,ref.path);
   if(file.revision!==pin||!Buffer.isBuffer(file.bytes)||file.bytes.length>1048576)return null;
   const blob=digest('sha1',Buffer.concat([Buffer.from('blob '+file.bytes.length+'\0'),file.bytes]));
   if(blob!==file.blobSha)return null;
   const record=JSON.parse(file.bytes.toString('utf8'));
   if(record.requestId!==ref.requestId||record.role!=='operating'||record.maintenance?.observedAtUtc!==ref.observedAt)return null;
   const envelope={record,repository,evidenceSha256:digest('sha256',file.bytes),authenticated:true,publicationAllowed:true};
   return projectControllerInventory(envelope)?envelope:null;
  }catch{return null;}
 };
}
