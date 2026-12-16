import {createHash} from 'node:crypto';
export function verifyDeliveredProposal(bytes,receipt,expected){
 const fail=code=>({verified:false,code});
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>1048576)return fail('ORIGINAL_BYTES_REQUIRED');
 if(receipt?.status!=='DELIVERED'||receipt.code!=='DEV_PRIVATE_DELIVERY_VERIFIED'||receipt.repository!=='ansqhd5774-Choi/zgmini-private-results'||receipt.proposalOnly!==true)return fail('RECEIPT_INVALID');
 if(!/^[a-zA-Z0-9-]{1,100}$/.test(expected?.requestId??'')||! /^[a-f0-9]{40}$/.test(expected?.sourceSha??'')||receipt.requestId!==expected.requestId||receipt.sourceSha!==expected.sourceSha)return fail('IDENTITY_MISMATCH');
 const sha256=createHash('sha256').update(bytes).digest('hex');
 const blobSha=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
 if(receipt.bytes!==bytes.length||receipt.sha256!==sha256||receipt.blobSha!==blobSha)return fail('DIGEST_MISMATCH');
 if(receipt.path!=='cline-development/'+expected.requestId+'/'+expected.sourceSha+'/'+sha256+'.json')return fail('PATH_MISMATCH');
 let a;try{a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return fail('ORIGINAL_INVALID');}
 if(a?.schema!=='ZGMINI_CLINE_STORED_PROPOSAL_V1'||a.evidence?.status!=='RESULT_VALID'||a.evidence.sourceSha!==expected.sourceSha||a.patch?.status!=='PATCH_VALID'||a.patch.requestId!==expected.requestId||a.patch.sourceSha!==expected.sourceSha||!Array.isArray(a.patch.changes)||!a.patch.changes.length||a.evidence.changesCount!==a.patch.changes.length)return fail('CONTENT_MISMATCH');
 return {verified:true,code:'ORIGINAL_VERIFIED',dedupKey:expected.requestId+'/'+expected.sourceSha+'/'+sha256};
}
