import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const yaml=readFileSync('.github/workflows/ci-approval-controller-b.yml','utf8');
const script=yaml.split("python3 - <<'PY'\n")[1].split('\n          PY')[0].split('\n').map(x=>x.slice(10)).join('\n');
const before='a'.repeat(40),after='b'.repeat(40);
const base={status:'ahead',behind_by:0,base_commit:{sha:before},merge_base_commit:{sha:before},files:[]};
function run(diff,fail=false){
 const dir=mkdtempSync(join(tmpdir(),'b-admission-'));
 try{
 const event=join(dir,'event'),output=join(dir,'output');
 writeFileSync(event,JSON.stringify({before,after,ref:'refs/heads/main'}));
 const stub="import urllib.request,io,os\ndef fake(*args,**kwargs):\n if os.environ['FAIL']=='true': raise OSError('mock failure')\n return io.BytesIO(os.environ['DIFF'].encode())\nurllib.request.urlopen=fake\n";
 const p=spawnSync('python3',['-c',stub+script],{encoding:'utf8',env:{...process.env,GITHUB_EVENT_PATH:event,GITHUB_OUTPUT:output,GH_TOKEN:'fixture',DIFF:JSON.stringify(diff),FAIL:String(fail)}});
 if(p.error)throw p.error;
 return {status:p.status,output:p.status===0?readFileSync(output,'utf8'):''};
 }finally{rmSync(dir,{recursive:true,force:true})}
}
test('ordinary change excluded',()=>assert.deepEqual(run({...base,files:[{status:'modified',filename:'controller/entry.mjs'}]}),{status:0,output:'candidate=false\n'}));
test('approval change admitted',()=>assert.equal(run({...base,files:[{status:'added',filename:'approvals/controller-updates/a.json'}]}).output,'candidate=true\n'));
test('rename out of approval path admitted',()=>assert.equal(run({...base,files:[{status:'renamed',filename:'docs/a.json',previous_filename:'approvals/controller-updates/a.json'}]}).output,'candidate=true\n'));
test('incomplete and failed reads fail closed',()=>{for(const diff of [{...base,files:Array(300).fill({})},{...base,behind_by:1},{...base,files:[{status:'renamed',filename:'x'}]}])assert.notEqual(run(diff).status,0);assert.notEqual(run(base,true).status,0)});
test('private bypass and public success dependency preserved',()=>{assert.match(yaml,/needs: \[public-admission\]/);assert.match(yaml,/github.event.repository.private == true \|\| \(needs.public-admission.result == 'success' && needs.public-admission.outputs.candidate == 'true'\)/);assert.match(yaml,/ref: cfe57f3d720219613c87eff21338de0d35edbf6b/);assert.match(yaml,/ref: d8b8090d80fc09f4462ae5d5c17d5244d7159cc3/)});
