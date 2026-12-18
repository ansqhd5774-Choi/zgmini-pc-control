import {createInstallationLedgerSelector} from './shared-ops-installation-ledger-selector.mjs';
import {createOfficialInstallationCollector} from './shared-ops-installation-result-provider.mjs';
// Authority functions must be supplied by the existing protected ledger owner.
export function createLedgerBackedInstallationCollector({officialReader,ledgerAuthority,publicRepositories,now,maxAgeMs}={}){
 for(const name of ['readLedger','authenticateLedger','verifyCurrentInstallation'])if(typeof ledgerAuthority?.[name]!=='function')throw Error('OPERATING_LEDGER_AUTHORITY_REQUIRED');
 const selector=createInstallationLedgerSelector({readLedger:c=>ledgerAuthority.readLedger(c),authenticateLedger:(c,raw)=>ledgerAuthority.authenticateLedger(c,raw),now,maxAgeMs});
 return createOfficialInstallationCollector({officialReader,selectRequest:c=>selector.selectRequest(c),verifyCurrentInstallation:(c,raw)=>ledgerAuthority.verifyCurrentInstallation(c,raw),publicRepositories});
}
