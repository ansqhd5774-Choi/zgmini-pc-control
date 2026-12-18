// Read-only Gmail adapter. Invoke only inside the authenticated Controller A route.
// No public result payload, credential access, or write operation is provided here.
const SCHEMA = 'ZGMINI_GMAIL_BRIDGE_V1';
const argsByOperation = Object.freeze({
 'profile.get': [],
 'label.list': [],
 'label.get': ['label_id'],
 'message.search': ['query','max_results','page_token','include_spam_trash'],
 'message.get': ['message_id','format'],
 'message.raw': ['message_id'],
 'thread.get': ['thread_id','format'],
 'attachment.get': ['message_id','attachment_id'],
});
const required = Object.freeze({
 'label.get':['label_id'], 'message.get':['message_id'],
 'message.raw':['message_id'], 'thread.get':['thread_id'],
 'attachment.get':['message_id','attachment_id'],
});
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,4096}$/.test(v);
export function validateGmailReadRequest(input) {
 if (!object(input) || Object.keys(input).sort().join(',') !== 'args,operation,requestId,schema' || input.schema !== SCHEMA ||
 typeof input.requestId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(input.requestId) ||
 typeof input.operation !== 'string' || !Object.hasOwn(argsByOperation,input.operation) || !object(input.args)) throw Error('GMAIL_REQUEST_INVALID');
 const {operation,args}=input;
 if (Object.keys(args).some(k=>!argsByOperation[operation].includes(k)) ||
 (required[operation]??[]).some(k=>!Object.hasOwn(args,k))) throw Error('GMAIL_ARGS_INVALID');
 for (const [k,v] of Object.entries(args)) {
  if (k.endsWith('_id') && !id(v)) throw Error('GMAIL_ARGS_INVALID');
  if (k==='query' && (typeof v!=='string'||v.length>4096)) throw Error('GMAIL_ARGS_INVALID');
  if (k==='page_token' && (typeof v!=='string'||!v.length||v.length>4096)) throw Error('GMAIL_ARGS_INVALID');
  if (k==='max_results' && (!Number.isInteger(v)||v<1||v>500)) throw Error('GMAIL_ARGS_INVALID');
  if (k==='include_spam_trash' && typeof v!=='boolean') throw Error('GMAIL_ARGS_INVALID');
  if (k==='format' && !(operation==='thread.get'?['full','metadata','minimal']:['full','metadata','minimal','raw']).includes(v)) throw Error('GMAIL_ARGS_INVALID');
 }
 return {schema:SCHEMA,requestId:input.requestId,operation,args:{...args}};
}
// Ports are trusted runtime dependencies, not caller-supplied request fields.
// This module does not authenticate the Controller or implement its durable claim.
export function createGmailReadAdapter({executeBridge,deliverPrivate}={}) {
 if(typeof executeBridge!=='function'||typeof deliverPrivate!=='function') throw Error('GMAIL_PORTS_REQUIRED');
 return async input=>{
  const request=validateGmailReadRequest(input);
  let response;
  try { response=await executeBridge(request); }
  catch { return {status:'UNKNOWN',code:'GMAIL_READ_FAILED'}; }
  if(!object(response)||response.schema!==SCHEMA||response.requestId!==request.requestId||
    response.operation!==request.operation||response.outcome!=='SUCCEEDED'||!object(response.result)||
    Object.keys(response).sort().join(',')!=='accounting,operation,outcome,requestId,result,schema'||
    !object(response.accounting)||Object.keys(response.accounting).sort().join(',')!=='gmailHttpAttempts,oauthHttpAttempts'||
    !Number.isSafeInteger(response.accounting.oauthHttpAttempts)||response.accounting.oauthHttpAttempts<0||response.accounting.oauthHttpAttempts>1||response.accounting.gmailHttpAttempts!==1)
   return {status:'UNKNOWN',code:'GMAIL_RESPONSE_INVALID'};
  try {
   const receipt=await deliverPrivate({requestId:request.requestId,operation:request.operation,result:response.result});
   if(!object(receipt)||receipt.status!=='DELIVERED'||receipt.requestId!==request.requestId)
    return {status:'UNKNOWN',code:'GMAIL_PRIVATE_DELIVERY_UNVERIFIED'};
  } catch { return {status:'UNKNOWN',code:'GMAIL_PRIVATE_DELIVERY_UNVERIFIED'}; }
  return {status:'PASS',code:'GMAIL_READ_COMPLETED'};
 };
}
