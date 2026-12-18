import {createHash} from 'node:crypto';
const hash=value=>createHash('sha256').update(value).digest('hex');
// Namespace and wrapper are configuration, not an authorization boundary.
export function createNotificationIdentity({namespace,heading}={}){
 if(typeof namespace!=='string'||! /^[A-Z0-9][A-Z0-9-]{0,47}$/.test(namespace)||typeof heading!=='string'||!heading.trim()||heading.length>200||/[\r\n]/.test(heading))throw Error('NOTIFICATION_CONFIG_INVALID');
 const prefix=namespace+'-';
 function marker(key){
  if(typeof key!=='string'||! /^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(key))throw Error('KEY_INVALID');
  return prefix+hash(key);
 }
 function attemptMarker(key,attemptId){
  const base=marker(key);
  if(typeof attemptId!=='string'||! /^[a-f0-9]{32}$/.test(attemptId))throw Error('ATTEMPT_INVALID');
  return prefix+hash(base+'\n'+attemptId);
 }
 function normalizePreview(body,expectedMarker){
  if(typeof body!=='string'||body.length>1048576||typeof expectedMarker!=='string'||!expectedMarker.startsWith(prefix)||! /^[a-f0-9]{64}$/.test(expectedMarker.slice(prefix.length)))return null;
  const lines=body.replace(/\r\n/g,'\n').split('\n').map(x=>x.trim()).filter(Boolean);
  if(lines[0]?.startsWith('[ChatGPT]('))lines.shift();
  if(lines[0]===heading)lines.shift();
  const first=lines[0]??'';
  return first===expectedMarker||first.startsWith(expectedMarker+' ')?expectedMarker+'\n':null;
 }
 return Object.freeze({marker,attemptMarker,normalizePreview});
}
