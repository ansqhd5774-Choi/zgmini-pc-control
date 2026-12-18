// Syntax and binding only; never grants execution authority.
// eventSha must originate from the existing authenticated Controller event.
const paths=Object.freeze({
 consumption:'controller/specs/public-readback/consumption-v1.json',
 employment:'controller/specs/public-readback/employment-v1.json'
});
export const PUBLIC_READBACK_OPERATION='public-market-spec-readback-readonly';
export const PUBLIC_READBACK_EXTRA=Object.freeze(['readbackTarget','readbackSpecPath','readbackSpecSha256']);
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
export function validPublicReadbackScope(request){
 return request?.operation===PUBLIC_READBACK_OPERATION&&
  typeof request.readbackTarget==='string'&&Object.hasOwn(paths,request.readbackTarget)&&
  request.readbackSpecPath===paths[request.readbackTarget]&&sha(request.readbackSpecSha256,64);
}
export function bindPublicReadbackScope(request,eventSha){
 if(!validPublicReadbackScope(request)||!sha(eventSha,40))return null;
 return Object.freeze({target:request.readbackTarget,path:request.readbackSpecPath,
  specSha256:request.readbackSpecSha256,sourceSha:eventSha});
}
