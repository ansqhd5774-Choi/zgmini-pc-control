import {inflateRawSync} from 'node:zlib';
const LIMIT=16777216;
async function bounded(response,max=LIMIT){
 if(!response.ok||!response.body)throw Error('ARTIFACT_HTTP');
 const chunks=[];let size=0;
 for await(const chunk of response.body){size+=chunk.length;if(size>max)throw Error('ARTIFACT_LIMIT');chunks.push(Buffer.from(chunk));}
 return Buffer.concat(chunks);
}
export function createArtifactTransport({token,repository,fetchImpl=fetch}={}){
 if(!token||repository!=='ansqhd5774-Choi/zgmini-pc-control')throw Error('ARTIFACT_POLICY');
 const base='https://api.github.com/repos/'+repository+'/actions/';
 const metrics={restRequests:0,downloadRequests:0};
 const get=path=>{metrics.restRequests++;return fetchImpl(base+path,{redirect:'manual',headers:{authorization:'Bearer '+token,accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)});};
 const id=n=>{if(!Number.isSafeInteger(n)||n<1)throw Error('ARTIFACT_ID');return n;};
 const json=async path=>JSON.parse((await bounded(await get(path),1048576)).toString('utf8'));
 return {metrics:()=>({...metrics}),async listCandidates(key){
 if(!/^[a-f0-9]{64}$/.test(key??''))return [];
 const ids=new Set();
 for(let page=1;page<=1;page++){
 const data=await json('artifacts?per_page=100&page='+page);
 if(!Array.isArray(data.artifacts)||!Number.isSafeInteger(data.total_count))return [];
 for(const a of data.artifacts)if(a.expired===false&&a.name?.startsWith('shared-ops-comparison-'+key+'-')&&Number.isSafeInteger(a.id))ids.add(a.id);
 if(ids.size>=16||data.artifacts.length<100||page*100>=data.total_count)return [...ids].slice(0,1);
 }
 return [...ids].slice(0,1);
 },readMetadata:n=>json('artifacts/'+id(n)),readRun:n=>json('runs/'+id(n)),async download(n){
 const r=await get('artifacts/'+id(n)+'/zip');
 if(r.status!==302)return bounded(r);
 const u=new URL(r.headers.get('location'));
 if(u.protocol!=='https:'||u.username||u.password||u.port||!/(^|\.)blob\.core\.windows\.net$/.test(u.hostname))throw Error('ARTIFACT_REDIRECT');
 metrics.downloadRequests++;return bounded(await fetchImpl(u,{redirect:'error',signal:AbortSignal.timeout(15000)}));
 }};
}
export function extractSingle(zip,name,max=LIMIT){
 if(!Buffer.isBuffer(zip)||zip.length<98||zip.length>LIMIT||zip.readUInt32LE(zip.length-22)!==0x06054b50)throw Error('ZIP_END');
 const e=zip.length-22;
 if(zip.readUInt16LE(e+4)||zip.readUInt16LE(e+6)||zip.readUInt16LE(e+8)!==1||zip.readUInt16LE(e+10)!==1||zip.readUInt16LE(e+20))throw Error('ZIP_COUNT');
 const c=zip.readUInt32LE(e+16),cs=zip.readUInt32LE(e+12);
 if(c+cs!==e||c+46>e||zip.readUInt32LE(c)!==0x02014b50)throw Error('ZIP_DIRECTORY');
 const flags=zip.readUInt16LE(c+8),method=zip.readUInt16LE(c+10),packed=zip.readUInt32LE(c+20),size=zip.readUInt32LE(c+24),nl=zip.readUInt16LE(c+28),extra=zip.readUInt16LE(c+30),comment=zip.readUInt16LE(c+32);
 if(flags&~0x808||size>max||c+46+nl+extra+comment!==e||zip.subarray(c+46,c+46+nl).toString()!==name||zip.readUInt32LE(c+42)!==0||zip.readUInt32LE(0)!==0x04034b50||zip.readUInt16LE(6)!==flags||zip.readUInt16LE(8)!==method)throw Error('ZIP_ENTRY');
 const ln=zip.readUInt16LE(26),le=zip.readUInt16LE(28),start=30+ln+le;
 if(zip.subarray(30,30+ln).toString()!==name||start+packed>c)throw Error('ZIP_LOCAL');
 const data=zip.subarray(start,start+packed),out=method===0?data:method===8?inflateRawSync(data,{maxOutputLength:max}):null;
 if(!out||out.length!==size)throw Error('ZIP_SIZE');return out;
}
