import {createGithubCasStorage} from './monitor-github-cas-storage.mjs';
const path='monitor/7057/inventory.json';
export function createMonitorLedgerGithubWriter({token,branch,fetchImpl=fetch}={}){
 const storage=createGithubCasStorage({token,branch,fetchImpl,repository:'ansqhd5774-Choi/zgmini-private-results',namespace:'7057',kind:'inventory',maxBytes:1048576,headline:'#7057 append authenticated monitor receipt'});
 return {readPinned:revision=>{if(typeof revision!=='string'||! /^[a-f0-9]{40}$/.test(revision))throw Error('REVISION_INVALID');return storage.readPinned({path,revision});},compareAndSwap:args=>storage.compareAndSwap({...args,path}),bootstrapInventory:args=>storage.bootstrapInventory({...args,path})};
}
