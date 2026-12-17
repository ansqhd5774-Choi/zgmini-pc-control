import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {approvedIonqNative,approvedCheckout} from './ionq-d1-readback-readonly.mjs';
import {inspectTaxonomyParity} from './calendar-taxonomy-readback-contract.mjs';
// Draft only: caller must be separately authorized for the fixed taxonomy keys.
export async function inspectCalendarTaxonomy(dataRoot,{localRows,fileSystem=fs}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,results:[]});
 let phase='CONFIG';
 try{
  if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot)||!Array.isArray(localRows))return unknown('INVALID_ARGUMENTS');
  const configPath=path.join(dataRoot,'pc-writer','config.json');
  const read=()=>{const r=readFixedReadonlyBytes(configPath,{fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});if(!r.ok)throw Error('CONFIG_UNAVAILABLE');return r.bytes;};
  const bytes=read(),config=JSON.parse(bytes.toString('utf8'));
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  if(!config.coreRelease||!/^[a-f0-9]{40}$/.test(config.source??'')||!/^[a-f0-9]{32}$/.test(config.account??'')||!uuid.test(config.core??'')||!uuid.test(config.history??''))return unknown('CONFIG_INVALID');
  phase='NATIVE';
  const selected=approvedIonqNative(dataRoot,config,fileSystem);
  phase='CLIENT_SOURCE';
  const root=approvedCheckout(dataRoot,config,fileSystem);
  phase='CLIENT_IMPORT';
  const {client,credential}=await import(pathToFileURL(path.join(root,'scripts/pc-writer/d1.mjs')).href);
  if(typeof client!=='function'||typeof credential!=='function')return unknown('CLIENT_UNAVAILABLE');
  const remote=client(config,()=>credential(root));
  phase='RECHECK';
  const verify=()=>{selected.verify();if(approvedCheckout(dataRoot,config,fileSystem)!==root||!read().equals(bytes))throw Error('SOURCE_CHANGED');};
  verify();
  return await inspectTaxonomyParity({localRows,query:async(sql,params)=>{verify();return (await remote.query(config.core,sql,params)).results;}});
 }catch{return unknown('TAXONOMY_'+phase+'_UNVERIFIED');}
}
