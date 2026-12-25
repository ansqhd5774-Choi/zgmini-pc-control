import crypto from 'node:crypto';
const MAX_MANIFEST_BYTES=65_536;
const isSha=value=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
const coded=code=>Object.assign(new Error(code),{code});
export function decodeIndependentWriterApprovalBlob(file,relative){
 if(!/^approvals\/writer-(?:preimage|effects)\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(relative)||
  file?.path!==relative||file.type!=='file'||file.encoding!=='base64'||
  !isSha(file.sha)||typeof file.content!=='string'||file.content.length>MAX_MANIFEST_BYTES*2)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const encoded=file.content.replace(/\s/g,'');
 if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const bytes=Buffer.from(encoded,'base64');
 if(!bytes.length||bytes.length>MAX_MANIFEST_BYTES||
  crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')!==file.sha)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 return bytes;
}
