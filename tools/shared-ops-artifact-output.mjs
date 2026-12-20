import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function createArtifactOutput({root}={}){
 if(typeof root!=='string'||!root)throw Error('OUTPUT_ROOT');
 const keys=new Set();
 return {keys:()=>[...keys].sort(),writeEvidence(key,bytes){
 if(!/^[a-f0-9]{64}$/.test(key)||!Buffer.isBuffer(bytes)||bytes.length>16777216)throw Error('OUTPUT_EVIDENCE');
 if(keys.has(key))return;
 const dir=join(root,key);
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'comparison-evidence.json'),bytes,{flag:'wx'});
 keys.add(key);
 }};
}
