import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {approvedIonqNative,approvedCheckout} from './ionq-d1-readback-readonly.mjs';
import {inspectTaxonomyParity} from './calendar-taxonomy-readback-contract.mjs';
// Candidate only: not registered as an operation. Requires explicit domain approval.
export async function inspectCalendarTaxonomyNative(dataRoot,localRows,{fileSystem=fs}={}){
 let phase='CONFIG';
 const unknown=()=>({status:'STATE_UNKNOWN',code:'TAXONOMY_'+phase+'_UNVERIFIED',results:[]});
 try{
  if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot)||!Array.isArray(localRows))return unknown();
  const configPath=path.join(dataRoot,'pc-writer','config.json');
  const read=()=>readFixedReadonlyBytes(configPath,{fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
  const initial=read();
  if(!initial.ok)return unknown();
  const config=JSON.parse(initial.bytes.toString('utf8'));
  if(!/^[a-f0-9]{40}$/.test(config.source??'')||!/^[a-f0-9]{32}$/.test(config.account??'')||!['core','history'].every(k=>/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(config[k]??'')))return unknown();
  phase='NATIVE';
  const selected=approvedIonqNative(dataRoot,config,fileSystem);
  phase='CLIENT_SOURCE';
  const root=approvedCheckout(dataRoot,config,fileSystem);
  phase='CLIENT';
  const {client,credential}=await import(pathToFileURL(path.join(root,'scripts/pc-writer/d1.mjs')).href);
  if(typeof client!=='function'||typeof credential!=='function')return unknown();
  phase='RECHECK';
  const verify=()=>{selected.verify();const current=read();if(!current.ok||!current.bytes.equals(initial.bytes)||approvedCheckout(dataRoot,config,fileSystem)!==root)throw Error('SOURCE_CHANGED');};
  verify();
  const remote=client(config,()=>credential(root));
  phase='QUERY';
  const result=await inspectTaxonomyParity({localRows,query:async(sql,params)=>{verify();return (await remote.query(config.core,sql,params)).results;}});
  return {...result,sourceSha:selected.sourceSha,clientSourceSha:config.source};
 }catch{return unknown();}
}
