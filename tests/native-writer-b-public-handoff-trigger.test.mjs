import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFailureIntakeFollowup,validateBoardEvent} from '../agent-handoff/queue-board-runner.mjs';
import {validateTrigger} from '../agent-handoff/queue-dispatcher.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const ref=repo+'/.github/workflows/agent-handoff-native-writer-b-failure-intake.yml@refs/heads/main';
const run={name:'ZGMINI CI Native Writer B Receiver Admission',event:'workflow_dispatch',
 actor:{login:'github-actions[bot]'},head_repository:{id:1442936296,full_name:repo},
 head_branch:'main',head_sha:'a'.repeat(40),id:12345,run_attempt:1,conclusion:'failure'};
const event={action:'completed',repository:{full_name:repo,private:false},workflow_run:run};
const env={GITHUB_WORKFLOW_REF:ref,GITHUB_JOB:'verify-and-select-after-native-writer-b-intake',
 GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',GITHUB_ACTOR:'github-actions[bot]',
 GITHUB_REPOSITORY:repo,GITHUB_EVENT_PATH:'C:\\event.json',ZGMINI_AGENT_HANDOFF_PUBLIC_ENABLED:'true'};
test('Native Public Writer B failure followup is accepted only with separate Public handoff opt-in',()=>{
 assert.equal(validateFailureIntakeFollowup(event,env,env.GITHUB_JOB),undefined);
 assert.equal(validateTrigger(event,env),undefined);
 assert.equal(validateBoardEvent(event,{...env,GITHUB_JOB:'authenticated-readonly-board-after-selection'}),undefined);
});
test('Public followup rejects missing opt-in, private repository, wrong actor, run, or head',()=>{
 for(const bad of [
  {...env,ZGMINI_AGENT_HANDOFF_PUBLIC_ENABLED:'false'},
  {...env,GITHUB_ACTOR:'someone-else'},
  {...env,GITHUB_WORKFLOW_REF:repo+'/.github/workflows/agent-handoff.yml@refs/heads/main'},
  {...env,GITHUB_REF:'refs/heads/feature'},
  {...env,GITHUB_JOB:'enqueue-native-writer-b-failure'}
 ])assert.throws(()=>validateFailureIntakeFollowup(event,bad,bad.GITHUB_JOB));
 assert.throws(()=>validateFailureIntakeFollowup({...event,repository:{...event.repository,private:true}},env,env.GITHUB_JOB));
 assert.throws(()=>validateFailureIntakeFollowup({...event,workflow_run:{...run,conclusion:'success'}},env,env.GITHUB_JOB));
 assert.throws(()=>validateFailureIntakeFollowup({...event,workflow_run:{...run,actor:{login:'owner'}}},env,env.GITHUB_JOB));
});
test('ordinary Private intake rules remain unchanged',()=>{
 const privateEnv={...env,GITHUB_WORKFLOW_REF:repo+'/.github/workflows/agent-handoff-pc-failure-intake.yml@refs/heads/main',
  GITHUB_ACTOR:'ansqhd5774-Choi'};
 const privateEvent={...event,repository:{full_name:repo,private:true},
  workflow_run:{...run,name:'ZGMINI PC Job',event:'issues',actor:{login:'ansqhd5774-Choi'},
   head_repository:{full_name:repo},created_at:'2026-11-29T00:00:00Z',conclusion:'failure'}};
 assert.equal(validateFailureIntakeFollowup(privateEvent,privateEnv,'verify-and-select-after-failure-intake'),undefined);
});
