// Executes exactly one owner-approved 16-to-16 refresh request on an operating PC runner.
import fs from 'node:fs';
import {main,validateRefreshApplyEvent} from './independent-cas-install.mjs';

function fail(code){console.log(JSON.stringify({status:'BLOCKED',code}));process.exitCode=1;}
async function run(){
 let event;
 try{event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));}
 catch{return fail('REFRESH_APPLY_EVENT_UNREADABLE');}
 const context=validateRefreshApplyEvent({event,env:process.env});
 if(!context)return fail('REFRESH_APPLY_EVENT_DENIED');
 try{
  const result=await main(['--apply',context.requestId]);
  console.log(JSON.stringify(result));
  if(result?.status!=='PASS')process.exitCode=1;
 }catch(error){
  fail(/^[A-Z][A-Z0-9_]{2,100}$/.test(error?.code??'')?error.code:'REFRESH_APPLY_RUNNER_FAILED');
 }
}
run().catch(()=>fail('REFRESH_APPLY_RUNNER_FAILED'));
