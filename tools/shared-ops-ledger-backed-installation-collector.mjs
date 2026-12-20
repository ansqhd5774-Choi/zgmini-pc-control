import {createWriterABundleVerifier} from './shared-ops-writer-a-bundle-verifier.mjs';
import {createInstallationLedgerSelector} from './shared-ops-installation-ledger-selector.mjs';
import {createOfficialInstallationCollector,createInstallationPublicationPolicy,createWriterExecutionPublicationPolicy} from './shared-ops-installation-result-provider.mjs';
// Authority functions must be supplied by the existing protected ledger owner.
export function createLedgerBackedInstallationCollector({officialReader,controllerOfficialReader,ledgerAuthority,publicRepositories,now,maxAgeMs,authorizePublication,writerExecutionProviders={}}={}){
 for(const name of ['readLedger','authenticateLedger','verifyCurrentInstallation'])if(typeof ledgerAuthority?.[name]!=='function')throw Error('OPERATING_LEDGER_AUTHORITY_REQUIRED');
 const policy=createInstallationPublicationPolicy({publicRepositories});
 const permit=async evidence=>policy(evidence)&&(authorizePublication===undefined||await authorizePublication(evidence)===true);
 const writerPolicy=createWriterExecutionPublicationPolicy({publicRepositories});
 // The protected owner supplies authenticated original readers. Never fall back
 // to historical installation/CAS-bundle projection when a lane proof is absent.
 const laneProviders=Object.fromEntries(['WriterA','WriterB'].map(component=>[component,async context=>{
  const read=writerExecutionProviders?.[component];
  if(typeof read!=='function')return null;
  try{
   const evidence=await read(context);
   if(!writerPolicy(evidence)||evidence.component!==component||
      typeof context?.now!=='string'||!Number.isFinite(Date.parse(context.now))||
      Date.parse(evidence.observedAt)>Date.parse(context.now)||
      Date.parse(context.now)-Date.parse(evidence.observedAt)>context.maxAgeMs)return null;
   return evidence;
  }catch{return null;}
 }]));
 const writerA=typeof ledgerAuthority.readAuthenticatedCurrentBundle==='function'?createWriterABundleVerifier({readAuthenticatedCurrentBundle:raw=>ledgerAuthority.readAuthenticatedCurrentBundle(raw),authorizePublication:permit}):null;
 const selector=createInstallationLedgerSelector({readLedger:c=>ledgerAuthority.readLedger(c),authenticateLedger:(c,raw)=>ledgerAuthority.authenticateLedger(c,raw),now,maxAgeMs});
 return createOfficialInstallationCollector({officialReader,controllerOfficialReader,selectRequest:c=>selector.selectRequest(c),verifyCurrentInstallation:async(c,raw)=>{
  const e=await (c==='WriterA'?(writerA?writerA(raw):null):ledgerAuthority.verifyCurrentInstallation(c,raw));
  if(c==='Controller'&&e?.authenticated===true)return {...e,publicationAllowed:e.publicationAllowed===true&&await permit(e)};
  return e;
 },publicRepositories,writerExecutionProviders:laneProviders});
}

// Owner-local composition: both Writer A ports originate from the same installed Watchdog.
// The caller must already be the protected owner; no remote execution or fallback.
export async function createProtectedWatchdogInstallationCollector({token,repositories,fetchImpl,authorities={},ledgerAuthority,publicRepositories,now,maxAgeMs}={}){
 const {pathToFileURL}=await import('node:url');
 if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)throw Error('PROTECTED_WATCHDOG_REQUIRED');
 const entry=pathToFileURL('E:/ZGmini/automation/pc-watchdog/runner-watchdog.mjs').href;
 if(!process.argv[1]||pathToFileURL(process.argv[1]).href!==entry)throw Error('PROTECTED_WATCHDOG_ENTRY_REQUIRED');
 const watchdog=await import(entry);
 return watchdog.createProtectedWatchdogInstallationCollector({token,repositories,fetchImpl,authorities,ledgerAuthority,publicRepositories,now,maxAgeMs});
}
