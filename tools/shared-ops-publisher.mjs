const labels=["저장소 목록 및 접근 경로","최종 갱신 시각","정보 최신성 및 유효 상태","저장소별 최종 Main SHA","최종 운영 Controller SHA","최종 운영 Writer A SHA","최종 운영 Writer B SHA","최종 운영 Core SHA","구성요소별 이전 운영 설치 SHA","Main과 운영 설치 SHA 일치 여부","Main과 운영 설치 SHA의 커밋 계보","운영 미반영 커밋 수","운영 미반영 변경 파일 목록","운영 구성요소별 버전 차이","최신 공통 운영 설치 검증 결과","최신 공통 운영 사후검증 결과","공통 보호 대상 및 보호 상태","공통 운영 구성요소 무결성","공통 운영 구성요소 호환성","진행 중인 공통 설치","진행 중인 공통 복구","공통 설치 및 자원 잠금 상태","공통 시스템 장애","공통 운영 제한 사항","공통 실행 환경 가용 상태","최신 공통 작업 지침 버전 및 경로","최신 공통 운영 정책 버전 및 경로","현재 사용 가능한 공식 Operation","현재 사용 가능한 공통 스킬","공식 실행 및 결과 회수 경로","공통 운영 원장 및 검증 증거 경로"];
const legacyLabels=labels.slice();
labels[5]="Writer A 인증 실행 소스 SHA";
labels[6]="Writer B 인증 실행 소스 SHA";
labels[8]="Controller·Core 이전 운영 설치 SHA";
import {createHash} from 'node:crypto';
const repo='ansqhd5774-Choi/zgmini-pc-control',issue=8074;
const start='<!-- shared-ops-snapshot:start -->',end='<!-- shared-ops-snapshot:end -->';
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
function validate(s){
 if(s?.schema!=='ZGMINI_SHARED_OPS_SNAPSHOT_V1'||!iso(s.generatedAt)||!iso(s.publishedAt)||s.publishedAt>s.generatedAt||!['VALID','PARTIAL'].includes(s.status)||Object.keys(s.fields??{}).length!==31)throw Error('SNAPSHOT_INVALID');
 const fields={};
 for(let i=1;i<=31;i++){
  const f=s.fields[i];
  if(!f||!['VALID','STALE','UNKNOWN',...([18,19,20].includes(i)?['PARTIAL']:[])].includes(f.status)||(f.status!=='UNKNOWN'&&(!iso(f.observedAt)||f.observedAt>s.generatedAt||typeof f.source!=='string'||!f.source||f.value==null)))throw Error('FIELD_INVALID');
  if(i!==2&&i!==3)fields[i]={status:f.status,value:f.value,source:f.source};
 }
 if(createHash('sha256').update(canonical({status:s.status,fields})).digest('hex')!==s.hash)throw Error('HASH_MISMATCH');
}
const escape=x=>JSON.stringify(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\x60/g,'&#96;').replace(/@/g,'&#64;');
export function renderManagedSnapshot(s,legacy=false){
 validate(s);
 return '\n<!-- shared-ops-meta:'+s.hash+':'+s.generatedAt+' -->\n**상태: '+s.status+'**\n\n'+(legacy?legacyLabels:labels).map((label,i)=>{
 const f=s.fields[i+1];return (i+1)+'. '+label+' — '+f.status+(f.value==null?'':' — '+escape(f.value))+(f.source?' — 출처 '+escape(f.source):'')+(f.observedAt?' — 관측 '+f.observedAt:'');
 }).join('\n')+'\n';
}

export function restoreManagedSnapshot(region){
 const lines=region.split('\n');
 const meta=/^<!-- shared-ops-meta:([a-f0-9]{64}):([^ ]+) -->$/.exec(lines[1]??'');
 const status=/^\*\*상태: (VALID|PARTIAL)\*\*$/.exec(lines[2]??'');
 if(!meta||!status||lines.length!==36)throw Error('RESTORE_FORMAT');
 const decode=x=>JSON.parse(x.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#96;/g,'\x60').replace(/&#64;/g,'@').replace(/&amp;/g,'&'));
 const fields={};
 const legacy=lines[9]?.startsWith('6. '+legacyLabels[5]+' — ');
 for(let i=1;i<=31;i++){
  const prefix=i+'. '+(legacy?legacyLabels:labels)[i-1]+' — ';
  const line=lines[i+3];
  if(!line?.startsWith(prefix))throw Error('RESTORE_FIELD');
  const tail=line.slice(prefix.length);
  if(tail==='UNKNOWN'){fields[i]={status:'UNKNOWN',value:null,source:null,observedAt:null};continue;}
  const m=/^(VALID|STALE|PARTIAL) — (.+) — 출처 ("(?:[^"\\]|\\.)*") — 관측 ([^ ]+)$/.exec(tail);
  if(!m)throw Error('RESTORE_FIELD');
  fields[i]={status:m[1],value:decode(m[2]),source:decode(m[3]),observedAt:m[4]};
 }
 const s={schema:'ZGMINI_SHARED_OPS_SNAPSHOT_V1',generatedAt:meta[2],publishedAt:fields[2].value,status:status[1],fields,hash:meta[1],changed:false};
 validate(s);
 if(fields[2].status!=='VALID'||fields[2].observedAt!==s.publishedAt||fields[3].status!=='VALID'||fields[3].value!==s.status||fields[3].observedAt!==s.generatedAt||renderManagedSnapshot(s,legacy)!==region)throw Error('RESTORE_MISMATCH');
 return s;
}

// serialize is an injected cross-run exclusive mechanism; not a local mutex.
export function createSharedOpsPublisher({transport,serialize,collect}={}){
 if(typeof transport?.read!=='function'||typeof transport?.updateBody!=='function'||typeof serialize!=='function'||typeof collect!=='function')throw Error('PUBLISHER_CONTRACT');
 return Object.freeze({async publish(){return serialize('shared-ops-8074',async()=>{
  const read=async()=>{const x=await transport.read({repository:repo,issue});if(x?.repository!==repo||x.issue!==issue||x.state!=='open'||typeof x.body!=='string')throw Error('TARGET_MISMATCH');return x.body;};
  const body=await read();
  if(body.split(start).length!==2||body.split(end).length!==2||body.indexOf(start)>body.indexOf(end))throw Error('MANAGED_REGION');
  const a=body.indexOf(start)+start.length,b=body.indexOf(end),region=body.slice(a,b);
  const m=[...region.matchAll(/<!-- shared-ops-meta:([a-f0-9]{64}):([^ ]+) -->/g)];
  if(m.length>1||(m.length===1&&!iso(m[0][2]))||(!m.length&&(region.includes('shared-ops-meta:')||!region.includes('31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN'))))throw Error('METADATA_INVALID');
  const old=m.length?{hash:m[0][1],at:m[0][2]}:null;
  const s=await collect({published:old,previous:old?restoreManagedSnapshot(region):null});validate(s);
  if(old&&s.generatedAt<old.at)return {status:'OLDER_SKIPPED',writes:0};
  if(old&&s.hash===old.hash&&!region.includes('6. '+legacyLabels[5]+' — '))return {status:'UNCHANGED',writes:0};
  if(old&&s.generatedAt===old.at&&s.hash!==old.hash)throw Error('SAME_TIME_CONFLICT');
  if(await read()!==body)throw Error('BODY_CHANGED');
  const notice="**상태: NOT_INITIALIZED — 자동 수집·갱신 기능 미개발. 아래 UNKNOWN은 실제 운영 장애를 의미하지 않는다.**\n\n";
  const prefix=body.slice(0,a);
  const next=(!old&&prefix.endsWith(notice+start)?prefix.slice(0,-(notice.length+start.length))+start:prefix)+renderManagedSnapshot(s)+body.slice(b);
  if(Buffer.byteLength(next,'utf8')>65536)throw Error('BODY_LIMIT');
  await transport.updateBody({repository:repo,issue,body:next});
  if(await read()!==next)throw Error('READBACK_MISMATCH');
  return {status:'PUBLISHED',writes:1,hash:s.hash};
 });}});
}

// A public snapshot digest is integrity evidence, not origin authentication.
// Only an independently supplied authority may attest a restored snapshot.
export async function authenticateRestoredSnapshot(snapshot,verifyPrevious){
 if(!snapshot||typeof verifyPrevious!=='function')return null;
 try{
  validate(snapshot);
  const proof=await verifyPrevious({hash:snapshot.hash,generatedAt:snapshot.generatedAt,publishedAt:snapshot.publishedAt});
  if(proof?.authenticated!==true||proof.complete!==true||proof.hash!==snapshot.hash||proof.generatedAt!==snapshot.generatedAt||proof.publishedAt!==snapshot.publishedAt)return null;
  return structuredClone(snapshot);
 }catch{return null;}
}

// Connect the existing collector and publisher without changing their contracts.
export function createCollectedSharedOpsPublisher({transport,serialize,collector,clock=()=>new Date().toISOString(),maxAgeMs,previous=null,verifyPrevious}={}){
 if(typeof collector?.collect!=='function'||typeof clock!=='function'||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('COLLECTOR_CONTRACT');
 if(previous)validate(previous);
 let retained=previous;
 return createSharedOpsPublisher({transport,serialize,collect:async({published,previous:restored})=>{
  const prior=restored??(published&&retained?.hash===published.hash?retained:null);
  const authenticatedPrevious=await authenticateRestoredSnapshot(prior,verifyPrevious);
  const snapshot=await collector.collect({now:clock(),maxAgeMs,previous:prior,authenticatedPrevious});
  validate(snapshot);
  retained=snapshot;
  return snapshot;
 }});
}
