// #6933: bounded saved Writer metadata, never independent D1 evidence.
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:null;
const status=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v)?v:null;
const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
const counts=(v,keys)=>Object.fromEntries(keys.map(k=>[k,count(v?.[k])]));
export function projectCompanySecEvidence(writer){
 const s=writer?.companySecRetained,d=writer?.companyDirectory;
 const source=typeof writer?.source==='string'&&/^[a-f0-9]{40}$/i.test(writer.source)?writer.source:null;
 const at=time(writer?.at);
 const expectedSource=typeof writer?.expectedSource==='string'&&/^[a-f0-9]{40}$/i.test(writer.expectedSource)?writer.expectedSource:null;
 const observedRunId=typeof writer?.nativeRunId==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(writer.nativeRunId)?writer.nativeRunId:null;
 const expectedRunId=typeof writer?.expectedNativeRunId==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(writer.expectedNativeRunId)?writer.expectedNativeRunId:null;
 const sourceMatch=expectedSource===null?null:source===expectedSource;
 const runMatch=expectedRunId===null?null:observedRunId===expectedRunId;
 const stale=at!==null&&Number.isFinite(Date.parse(writer?.observedAt))&&Date.parse(at)<Date.parse(writer.observedAt)-86400000;
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)?v:null;
 const base={evidenceScope:'SAVED_WRITER_REPORT_ONLY',source,at,
  coreCycleId:uuid(writer?.coreCycleId),nativeRunId:uuid(writer?.nativeRunId),
  mode:writer?.mode==='PUBLISH'?'PUBLISH':writer?.mode==='DRY_RUN'?'DRY_RUN':null,
  writerStatus:status(writer?.status),sourceMatch,runMatch,stale:stale===true,globalCoverageVerified:false,freshD1Verified:false};
 if(!obj(s))return {...base,state:s===undefined?'NOT_RECORDED':'INVALID'};
 const rows=Array.isArray(s.results)&&s.results.length<=20?s.results:null;
 const histogram=rows===null?null:Object.create(null);
 if(rows)for(const row of rows){const k=status(row?.publication?.status)??'INVALID';histogram[k]=(histogram[k]??0)+1;}
 const rotation=obj(s.rotation)?{nextGroup:['pending','normal'].includes(s.rotation.nextGroup)?s.rotation.nextGroup:null,
  cursorPresent:Object.fromEntries(['pending','normal'].map(k=>[k,typeof s.rotation.cursors?.[k]==='string'&&s.rotation.cursors[k].length>0&&s.rotation.cursors[k].length<=512]))}:null;
 const directory=obj(d)?{status:status(d.status),...counts(d,['d1Writes','confirmedWrites']),reason:status(d.reason)}:null;
 const failures=Array.isArray(writer?.failures)?writer.failures.slice(0,32).map(x=>({
  stage:typeof x?.id==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(x.id)?x.id:null,
  reason:status(x?.reason),code:status(x?.code)
 })):null;
 const resultDetails=rows===null?null:rows.map(x=>({
  publicationStatus:status(x?.publication?.status),
  d1Writes:count(x?.publication?.d1Writes),
  providerCalls:count(x?.publication?.providerCalls)
 }));
 return {...base,state:source&&at&&base.mode==='PUBLISH'&&sourceMatch!==false&&runMatch!==false&&!stale?'RECORDED_NOT_FRESHNESS_VERIFIED':'UNVERIFIED',
  status:status(s.status),...counts(s,['eligible','selected','processed','remainingInSweep','pending','unresolvedLedgerCount','confirmedWrites','d1Writes']),
  blockedCount:Array.isArray(s.blocked)?count(s.blocked.length):null,stopped:status(s.stopped),
  resultDetails,failures,failuresTruncated:Array.isArray(writer?.failures)&&writer.failures.length>32,
  histogram,rotation,directory};
}
