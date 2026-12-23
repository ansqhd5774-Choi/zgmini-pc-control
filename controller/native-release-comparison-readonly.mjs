import {createHash} from 'node:crypto';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import {collectGithubReleaseInventory} from './native-release-github-adapter.mjs';
import {compareReleaseInventory} from './native-release-inventory-compare.mjs';
export async function compareSelectedNativeReleaseReadonly({sourceSha,token,readSnapshot=readNativeCoreSnapshotSync,collect=collectGithubReleaseInventory}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,operationalWrites:0,d1Writes:0,sqliteOpened:false});
 if(!/^[a-f0-9]{40}$/.test(sourceSha??''))return unknown('GITHUB_SOURCE_INVALID');
 try{
 const before=readSnapshot({includeInventory:true}),selected=before.nativeCore?.selected;
 const local=before.selectedReleaseInventory;
 if(before.nativeCore?.status!=='PASS'||selected?.status!=='VERIFIED'||local?.status!=='PASS'||local.manifestSha256!==selected.manifestSha256)return unknown('SELECTED_INVENTORY_UNVERIFIED');
 const expectedPaths=local.files.map(f=>f.path);
 if(local.sourceSha!==selected.sourceSha||!Array.isArray(local.files)||!local.files.length||local.files.some(f=>typeof f.path!=='string'))return unknown('SELECTED_INVENTORY_SCOPE_INVALID');
 const remote=await collect({sourceSha,expectedPaths,token});
 if(remote?.complete===false&&remote.status==='STATE_UNKNOWN'&&['INVALID_SCOPE','TREE_UNVERIFIED','TREE_PATH_DUPLICATE','SCOPED_ENTRY_UNVERIFIED','BYTE_BUDGET_EXCEEDED','BLOB_UNVERIFIED','REMOTE_READ_FAILED'].includes(remote.code))return unknown(remote.code);
 if(remote?.sourceSha!==sourceSha)return unknown('REMOTE_SOURCE_UNVERIFIED');
 if(remote?.complete!==true||remote?.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||remote.expectedPathCount!==expectedPaths.length||remote.scopePathsSha256!==createHash('sha256').update(JSON.stringify([...expectedPaths].sort())).digest('hex'))return unknown('REMOTE_SCOPE_UNVERIFIED');
 const after=readSnapshot({includeInventory:true}),next=after.nativeCore?.selected,nextInventory=after.selectedReleaseInventory;
 if(after.nativeCore?.status!=='PASS'||next?.sourceSha!==selected.sourceSha||next?.manifestSha256!==selected.manifestSha256||nextInventory?.status!=='PASS'||nextInventory.inventorySha256!==local.inventorySha256)return unknown('SELECTED_RELEASE_CHANGED');
 return {...compareReleaseInventory(local,remote),selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',manifestSha256:local.manifestSha256,operationalWrites:0,d1Writes:0,sqliteOpened:false};
 }catch{return unknown('COMPARISON_UNAVAILABLE');}
}
