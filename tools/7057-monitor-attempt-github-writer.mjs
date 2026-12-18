import {createGithubCasStorage} from './monitor-github-cas-storage.mjs';
function writer({token,branch,fetchImpl=fetch}={},kind){
 if(branch!=='main')throw Error('WRITER_CONFIG_INVALID');
 const storage=createGithubCasStorage({token,branch,fetchImpl,repository:'ansqhd5774-Choi/zgmini-private-results',namespace:'7057',kind,maxBytes:65536,headline:kind==='attempts'?'#7057 register notification attempt':'#7057 store correlation evidence'});
 return {createOnlyCAS:storage.createOnlyCAS,readPinned:async args=>{const {revision,bytes}=await storage.readPinned(args);return {revision,bytes};}};
}
export function createAttemptGithubWriter(options){return writer(options,'attempts');}
export function createReceiptGithubWriter(options){return {...writer(options,'receipts'),readAttempt:writer(options,'attempts').readPinned};}
