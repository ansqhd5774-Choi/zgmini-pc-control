import {createWriterABundleVerifier} from './shared-ops-writer-a-bundle-verifier.mjs';
import {createInstallationLedgerSelector} from './shared-ops-installation-ledger-selector.mjs';
import {createOfficialInstallationCollector} from './shared-ops-installation-result-provider.mjs';
// Authority functions must be supplied by the existing protected ledger owner.
export function createLedgerBackedInstallationCollector({officialReader,controllerOfficialReader,ledgerAuthority,publicRepositories,now,maxAgeMs}={}){
 for(const name of ['readLedger','authenticateLedger','verifyCurrentInstallation'])if(typeof ledgerAuthority?.[name]!=='function')throw Error('OPERATING_LEDGER_AUTHORITY_REQUIRED');
 const writerA=typeof ledgerAuthority.readAuthenticatedCurrentBundle==='function'?createWriterABundleVerifier({readAuthenticatedCurrentBundle:raw=>ledgerAuthority.readAuthenticatedCurrentBundle(raw)}):null;
 const selector=createInstallationLedgerSelector({readLedger:c=>ledgerAuthority.readLedger(c),authenticateLedger:(c,raw)=>ledgerAuthority.authenticateLedger(c,raw),now,maxAgeMs});
 return createOfficialInstallationCollector({officialReader,controllerOfficialReader,selectRequest:c=>selector.selectRequest(c),verifyCurrentInstallation:(c,raw)=>c==='WriterA'?(writerA?writerA(raw):null):ledgerAuthority.verifyCurrentInstallation(c,raw),publicRepositories});
}

// Owner-local composition: both Writer A ports originate from the same installed Watchdog.
// The caller must already be the protected owner; no remote execution or fallback.
export async function createProtectedWatchdogInstallationCollector({token,repositories,fetchImpl,authorities={},ledgerAuthority,publicRepositories,now,maxAgeMs}={}){
 const {pathToFileURL}=await import('node:url');
 if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)throw Error('PROTECTED_WATCHDOG_REQUIRED');
 const entry=pathToFileURL('E:/ZGmini/automation/pc-watchdog/runner-watchdog.mjs').href;
 if(!process.argv[1]||pathToFileURL(process.argv[1]).href!==entry)throw Error('PROTECTED_WATCHDOG_ENTRY_REQUIRED');
 const watchdog=await import(entry);
 if(!await watchdog.loadProtectedSharedOpsAuth())throw Error('PROTECTED_SHARED_AUTH_UNVERIFIED');
 const receipts=watchdog.createProtectedWriterBundleReceiptAuthority();
 const current=watchdog.createProtectedCurrentWriterBundleAuthority();
 const {createOfficialResultReader}=await import('./shared-ops-official-result-reader.mjs');
 const officialReader=createOfficialResultReader({token,repositories,fetchImpl,authorities:{...authorities,readAuthenticatedWriterBundleReceipt:q=>receipts.readAuthenticatedWriterBundleReceipt(q)}});
 return createLedgerBackedInstallationCollector({officialReader,ledgerAuthority:{readLedger:c=>ledgerAuthority.readLedger(c),authenticateLedger:(c,raw)=>ledgerAuthority.authenticateLedger(c,raw),verifyCurrentInstallation:(c,raw)=>ledgerAuthority.verifyCurrentInstallation(c,raw),readAuthenticatedCurrentBundle:raw=>current.readAuthenticatedCurrentBundle(raw)},publicRepositories,now,maxAgeMs});
}
