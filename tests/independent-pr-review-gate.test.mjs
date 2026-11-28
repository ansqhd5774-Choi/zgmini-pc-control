import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessReviews, runGate} from '../tools/independent-pr-review-gate.mjs';

const head='a'.repeat(40);
const approved=(login,commit_id=head,submitted_at='2026-11-29T00:00:00Z',state='APPROVED',author_association='COLLABORATOR')=>({
  user:{login},commit_id,submitted_at,state,author_association
});

test('accepts a formal approval from an eligible collaborator on the exact current head',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[approved('reviewer')]});
  assert.deepEqual(result,{approved:true,code:'INDEPENDENT_REVIEW_APPROVED',reviewer:'reviewer'});
});

test('accepts owner and organization-member reviews when they are not the PR author',()=>{
  for (const association of ['OWNER','MEMBER']) {
    const result=assessReviews({author:'author',headSha:head,reviews:[approved('reviewer',head,undefined,'APPROVED',association)]});
    assert.equal(result.code,'INDEPENDENT_REVIEW_APPROVED',association);
  }
});

test('rejects public-contributor approvals without collaborator or member association',()=>{
  for (const association of ['CONTRIBUTOR','FIRST_TIME_CONTRIBUTOR','FIRST_TIMER','NONE','']) {
    const result=assessReviews({author:'author',headSha:head,reviews:[approved('reviewer',head,undefined,'APPROVED',association)]});
    assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED',association);
  }
});

test('rejects review records with missing reviewer association',()=>{
  const review=approved('reviewer');
  delete review.author_association;
  assert.equal(assessReviews({author:'author',headSha:head,reviews:[review]}).code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('does not treat case-variant copies of one GitHub login as separate reviewers',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[
    approved('Reviewer'),
    approved('reviewer',head,'2026-11-29T00:01:00Z','COMMENTED')
  ]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('rejects author self-approval',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[approved('author')]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('rejects an approval against an older commit',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[approved('reviewer','b'.repeat(40))]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('a later non-approval supersedes the same reviewers earlier approval',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[
    approved('reviewer',head,'2026-11-29T00:00:00Z','APPROVED'),
    approved('reviewer',head,'2026-11-29T00:01:00Z','CHANGES_REQUESTED')
  ]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_CHANGES_REQUESTED');
});

test('a latest eligible changes-requested review blocks another reviewer approval',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[
    approved('reviewer-one'),
    approved('reviewer-two',head,'2026-11-29T00:01:00Z','CHANGES_REQUESTED')
  ]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_CHANGES_REQUESTED');
});

test('rejects bot approvals',()=>{
  const result=assessReviews({author:'author',headSha:head,reviews:[approved('dependency-bot[bot]')]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('fails closed on invalid review context',()=>{
  assert.equal(assessReviews({author:'author',headSha:head,reviews:null}).code,'INDEPENDENT_REVIEW_CONTEXT_INVALID');
});

test('supports manual workflow dispatch using an explicit PR number',async()=>{
  let requestedUrl='';
  const result=await runGate({
    event:{inputs:{pr_number:'42'}},
    repo:'owner/repo',token:'read-only-token',
    request:async url=>{requestedUrl=url;return {base:{ref:'main'},state:'open',user:{login:'author'},head:{sha:head}}},
    reviewReader:async()=>[]
  });
  assert.equal(requestedUrl.endsWith('/pulls/42'),true);
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
});

test('rejects a PR that does not target main',async()=>{
  const result=await runGate({
    event:{pull_request:{number:7}},
    repo:'owner/repo',token:'read-only-token',
    request:async()=>({base:{ref:'release'},state:'open',user:{login:'author'},head:{sha:head}}),
    reviewReader:async()=>[]
  });
  assert.equal(result.code,'INDEPENDENT_REVIEW_SCOPE_INVALID');
});

test('propagates a failed GitHub review read instead of treating missing data as approval',async()=>{
  await assert.rejects(
    runGate({
      event:{pull_request:{number:19}},
      repo:'owner/repo',token:'read-only-token',
      request:async()=>({base:{ref:'main'},state:'open',user:{login:'author'},head:{sha:head}}),
      reviewReader:async()=>{throw new Error('GITHUB_REVIEW_READ_FAILED_403')}
    }),
    /GITHUB_REVIEW_READ_FAILED_403/
  );
});

test('rejects an approval when the current HEAD is missing',()=>{
  const result=assessReviews({author:'author',headSha:null,reviews:[approved('reviewer')]});
  assert.equal(result.code,'INDEPENDENT_REVIEW_CONTEXT_INVALID');
});

test('reads the live PR head and fails closed when no eligible external approval exists',async()=>{
  const calls=[];
  const result=await runGate({
    event:{pull_request:{number:12}},
    repo:'owner/repo',token:'read-only-token',
    request:async url=>{calls.push(url);return {base:{ref:'main'},state:'open',user:{login:'author'},head:{sha:head}}},
    reviewReader:async()=>[approved('outsider',head,undefined,'APPROVED','CONTRIBUTOR')]
  });
  assert.equal(calls.length,1);
  assert.equal(result.code,'INDEPENDENT_REVIEW_REQUIRED');
  assert.equal(result.headSha,head);
});
