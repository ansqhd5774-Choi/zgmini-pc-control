const policies=Object.freeze({
 Controller:['controller-operating-audit-readonly','CONTROLLER_INSTALLATION'],
 WriterA:['WATCHDOG_CAS_BUNDLE'],
 WriterB:['WRITER_B_RECEIVER_INSTALLATION'],
 Core:['core-status','pc-source-origin-readonly']
});
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const routes=['GENERAL_RETAINED','GENERAL_PAGED','INDEPENDENT_A','INDEPENDENT_B','INDEPENDENT_CAS_WRITER_A'];
// Consume an existing authenticated ledger projection, never discover or execute jobs.
export function createInstallationLedgerSelector({readLedger,authenticateLedger,now=()=>new Date().toISOString(),maxAgeMs=300000}={}){
 if(typeof readLedger!=='function'||typeof authenticateLedger!=='function'||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INSTALLATION_LEDGER_AUTHORITY');
 return Object.freeze({async selectRequest(component){
  if(!Object.hasOwn(policies,component))throw Error('INSTALLATION_COMPONENT');
  const raw=await readLedger(component),ledger=await authenticateLedger(component,raw),clock=now();
  if(!iso(clock)||!ledger||ledger.component!==component||ledger.complete!==true||!hash(ledger.evidenceSha256)||!iso(ledger.observedAt)||Date.parse(ledger.observedAt)>Date.parse(clock)||Date.parse(clock)-Date.parse(ledger.observedAt)>maxAgeMs||!Array.isArray(ledger.entries))return null;
  // The authority must identify the current record; never fall back to an older success.
  const current=ledger.entries.filter(e=>e?.current===true);
  if(current.length!==1)return null;
  const e=current[0],q=e.request;
  if(!policies[component].includes(e.scope)||!hash(e.recordSha256)||!q||!routes.includes(q.route)||!Number.isSafeInteger(q.issueNumber)||q.issueNumber<1)return null;
  if(component==='WriterA'&&(q.route!=='INDEPENDENT_CAS_WRITER_A'||q.operation!=='writer-bundle-refresh-preimage-readonly'||!hash(q.requestBodySha256)||typeof q.requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(q.requestId)))return null;
  if(component!=='WriterA'&&q.route==='INDEPENDENT_CAS_WRITER_A')return null;
  if(component==='WriterB'&&q.route!=='INDEPENDENT_B')return null;
  if(component==='Core'&&q.route==='INDEPENDENT_B')return null;
  if(component==='Controller'&&q.route==='INDEPENDENT_B'&&e.scope!=='CONTROLLER_INSTALLATION')return null;
  if(q.route==='GENERAL_PAGED'||q.route==='GENERAL_RETAINED'){
   if(!sha(q.revision)||!hash(q.expectedSha256)||typeof q.repository!=='string'||typeof q.jobId!=='string'||typeof q.requestId!=='string'||!policies[component].includes(q.operation))return null;
   if(q.route==='GENERAL_PAGED'&&!hash(q.envelopeSha256))return null;
  }else if(!hash(q.receiptSha256))return null;
  if(q.route==='INDEPENDENT_B'&&(!sha(q.revision)||!hash(q.resultSha256)))return null;
  return Object.freeze({...q});
 }});
}
