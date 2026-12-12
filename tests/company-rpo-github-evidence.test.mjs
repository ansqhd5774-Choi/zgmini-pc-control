import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

import {
  SCHEMA,
  encodeOwnerGrant,
  inspectOwnerGrant,
  collectOwnerGrant
} from '../controller/company-rpo-github-evidence.mjs';

const repo = 'ansqhd5774-Choi/zgmini-pc-control';
const owner = 'ansqhd5774-Choi';
const root = 'repos/'+repo;
const issueUrl =
  'https://api.github.com/'+root+'/issues/123';

const hash = s =>
  createHash('sha256').update(s).digest('hex');

function fixture() {
  const expected = {
    sourceSha:'a'.repeat(40),
    manifestSha256:'b'.repeat(64),
    scopeSha256:'c'.repeat(64),
    configSha256:'d'.repeat(64)
  };

  const grant = {
    schema:SCHEMA,
    scope:'COMPANY_RPO_STORED_PUBLICATION',
    ...expected,
    notBefore:'2026-12-12T02:00:00Z',
    notAfter:'2026-12-12T04:00:00Z'
  };

  const body = encodeOwnerGrant(grant);

  return {
    pin:{
      issueNumber:123,
      commentId:456,
      bodySha256:hash(body)
    },
    expected,
    now:Date.parse('2026-12-12T03:00:00Z'),
    repository:{
      id:1442936296,
      full_name:repo,
      private:true,
      owner:{id:327938088,login:owner}
    },
    issue:{
      number:123,
      url:issueUrl,
      state:'open'
    },
    comment:{
      id:456,
      issue_url:issueUrl,
      user:{
        id:327938088,
        login:owner,
        type:'User'
      },
      author_association:'OWNER',
      performed_via_github_app:null,
      created_at:'2026-12-12T01:59:00Z',
      updated_at:'2026-12-12T01:59:00Z',
      body
    }
  };
}

function check(result,status) {
  assert.equal(result.status,status);
  assert.equal(result.publicationAllowed,false);
}

function repin(f,change) {
  const grant = JSON.parse(f.comment.body);
  Object.assign(grant,change);
  f.comment.body = encodeOwnerGrant(grant);
  f.pin.bodySha256 = hash(f.comment.body);
}

test('01 valid owner observation',()=>{
  check(inspectOwnerGrant(fixture()),
    'OWNER_GRANT_OBSERVED');
});

const cases = [
  ['invalid pin',f=>{f.pin.commentId=0},
    'INVALID_PIN'],
  ['wrong repository ID',f=>{f.repository.id=1},
    'REPOSITORY_MISMATCH'],
  ['public repository',f=>{f.repository.private=false},
    'REPOSITORY_MISMATCH'],
  ['wrong owner ID',f=>{f.repository.owner.id=1},
    'REPOSITORY_MISMATCH'],
  ['closed approval',f=>{f.issue.state='closed'},
    'APPROVAL_NOT_ACTIVE'],
  ['pull request',f=>{f.issue.pull_request={}},
    'APPROVAL_NOT_ACTIVE'],
  ['wrong comment issue',f=>{f.comment.issue_url+='x'},
    'OWNER_PROVENANCE_MISMATCH'],
  ['wrong author ID',f=>{f.comment.user.id=1},
    'OWNER_PROVENANCE_MISMATCH'],
  ['bot',f=>{f.comment.user.type='Bot'},
    'OWNER_PROVENANCE_MISMATCH'],
  ['app',f=>{f.comment.performed_via_github_app={id:1}},
    'OWNER_PROVENANCE_MISMATCH'],
  ['edited approval',f=>{
    f.comment.updated_at='2026-12-12T02:01:00Z'
  },'APPROVAL_EDITED_OR_INVALID_TIME'],
  ['body tamper',f=>{f.comment.body+=' '},
    'APPROVAL_BODY_MISMATCH'],
  ['wrong scope',f=>repin(f,{scope:'EMPLOYMENT_R6'}),
    'INVALID_GRANT_SCOPE'],
  ['expired',f=>{
    f.now=Date.parse('2026-12-12T04:00:00Z')
  },'GRANT_NOT_CURRENT'],
  ['future',f=>{
    f.now=Date.parse('2026-12-12T01:59:30Z')
  },'GRANT_NOT_CURRENT'],
  ['reversed lifetime',f=>repin(f,{
    notAfter:'2026-12-12T02:00:00Z'
  }),'INVALID_GRANT_LIFETIME'],
  ['duplicate JSON',f=>{
    f.comment.body='{"scope":"OTHER",'+
      f.comment.body.slice(1);
    f.pin.bodySha256=hash(f.comment.body);
  },'INVALID_GRANT'],
  ['noncanonical JSON',f=>{
    f.comment.body+=' ';
    f.pin.bodySha256=hash(f.comment.body);
  },'INVALID_GRANT']
];

for(const [name,change,status] of cases) {
  test(name,()=>{
    const f=fixture();
    change(f);
    check(inspectOwnerGrant(f),status);
  });
}

for(const key of [
  'sourceSha','manifestSha256',
  'scopeSha256','configSha256'
]) {
  test('binding '+key,()=>{
    const f=fixture();
    f.expected[key]='f'.repeat(f.expected[key].length);
    check(inspectOwnerGrant(f),'GRANT_BINDING_MISMATCH');
  });
}

function collector(f,change=()=>{}) {
  let calls=0;

  const data = {
    [root]:f.repository,
    [root+'/issues/123']:f.issue,
    [root+'/issues/comments/456']:f.comment
  };

  return {
    args:{
      pin:f.pin,
      expected:f.expected,
      clock:()=>f.now,
      getJson:async path=>{
        calls++;
        assert.ok(Object.hasOwn(data,path));
        change(calls,path,f);
        return structuredClone(data[path]);
      }
    },
    calls:()=>calls
  };
}

test('24 two complete observations',async()=>{
  const c=collector(fixture());
  check(await collectOwnerGrant(c.args),
    'OWNER_GRANT_READBACK_VERIFIED');
  assert.equal(c.calls(),6);
});

test('25 closed during readback',async()=>{
  const c=collector(fixture(),(n,p,f)=>{
    if(n===4) f.issue.state='closed';
  });

  check(await collectOwnerGrant(c.args),
    'APPROVAL_NOT_ACTIVE');
});

test('26 deleted comment during readback',async()=>{
  const c=collector(fixture(),n=>{
    if(n===6) throw Error('404');
  });

  check(await collectOwnerGrant(c.args),
    'GITHUB_EVIDENCE_UNAVAILABLE');
});

test('27 edited during readback',async()=>{
  const c=collector(fixture(),(n,p,f)=>{
    if(n===4)
      f.comment.updated_at='2026-12-12T02:30:00Z';
  });

  check(await collectOwnerGrant(c.args),
    'APPROVAL_EDITED_OR_INVALID_TIME');
});

test('28 expires during readback',async()=>{
  const c=collector(fixture(),(n,p,f)=>{
    if(n===4)
      f.now=Date.parse('2026-12-12T04:00:00Z');
  });

  check(await collectOwnerGrant(c.args),
    'GRANT_NOT_CURRENT');
});

test('29 missing authenticated reader',async()=>{
  check(await collectOwnerGrant({}),
    'INVALID_COLLECTOR_INPUT');
});

test('30 invalid evidence stops after first read',async()=>{
  const f=fixture();
  f.issue.state='closed';
  const c=collector(f);

  check(await collectOwnerGrant(c.args),
    'APPROVAL_NOT_ACTIVE');

  assert.equal(c.calls(),3);
});

test('31 caller-supplied evidence grants no authority',async()=>{
  const c=collector(fixture());

  check(await collectOwnerGrant(c.args),
    'OWNER_GRANT_READBACK_VERIFIED');
});
