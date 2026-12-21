import {execFileSync} from 'node:child_process';
// Require the producer revision to be an ancestor of the actual checkout,
// and every executable producer input to be byte-identical to the checkout.
export function createSourceVerifier({checkout,paths,git=execFileSync}={}){
 if(!/^[a-f0-9]{40}$/.test(checkout??'')||!Array.isArray(paths)||!paths.length)throw Error('SOURCE_POLICY');
 return async ({sha,workflowPath})=>{
 try{
 if(!/^[a-f0-9]{40}$/.test(sha??'')||!paths.includes(workflowPath))return false;
 const run=args=>git('git',args,{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']}).trim();
 if(run(['rev-parse','HEAD'])!==checkout)return false;
 run(['merge-base','--is-ancestor',sha,checkout]);
 for(const path of paths){
 if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..'))return false;
 const before=run(['rev-parse',sha+':'+path]),after=run(['rev-parse',checkout+':'+path]);
 if(!/^[a-f0-9]{40}$/.test(before)||before!==after)return false;
 }
 return true;
 }catch{return false;}
 };
}
