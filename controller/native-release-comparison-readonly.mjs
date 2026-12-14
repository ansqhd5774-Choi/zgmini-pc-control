import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import {collectGithubReleaseInventory} from './native-release-github-adapter.mjs';
import {compareReleaseInventory} from './native-release-inventory-compare.mjs';
export async function compareSelectedNativeReleaseReadonly({sourceSha,token,readSnapshot=readNativeCoreSnapshotSync,collect=collectGithubReleaseInventory}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,operationalWrites:0,d1Writes:0,sqliteOpened:false});
 if(!/^[a-f0-9]{40}$/.test(sourceSha??''))return unknown('GITHUB_SOURCE_INVALID');
 try{
 const before=readSnapshot({includeInventory:true}),selected=before.nativeCore?.selected;
 const local=before.identities?.[selected?.sourceSha]?.releaseInventory;
 if(before.nativeCore?.status!=='PASS'||selected?.status!=='VERIFIED'||local?.status!=='PASS'||local.manifestSha256!==selected.manifestSha256)return unknown('SELECTED_INVENTORY_UNVERIFIED');
 const remote=await collect({sourceSha,token});
 if(remote?.sourceSha!==sourceSha)return unknown('REMOTE_SOURCE_UNVERIFIED');
 const after=readSnapshot({includeInventory:true}),next=after.nativeCore?.selected,nextInventory=after.identities?.[next?.sourceSha]?.releaseInventory;
 if(after.nativeCore?.status!=='PASS'||next?.sourceSha!==selected.sourceSha||next?.manifestSha256!==selected.manifestSha256||nextInventory?.status!=='PASS'||nextInventory.inventorySha256!==local.inventorySha256)return unknown('SELECTED_RELEASE_CHANGED');
 return {...compareReleaseInventory(local,remote),selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',manifestSha256:local.manifestSha256,operationalWrites:0,d1Writes:0,sqliteOpened:false};
 }catch{return unknown('COMPARISON_UNAVAILABLE');}
}
