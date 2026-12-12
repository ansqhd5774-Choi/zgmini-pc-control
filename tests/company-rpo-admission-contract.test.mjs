import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHash,
  generateKeyPairSync,
  sign
} from 'node:crypto';

import {
  SCHEMA,
  encodeAdmission,
  verifyCompanyRpoAdmission
} from '../controller/company-rpo-admission-contract.mjs';

const keys = generateKeyPairSync('ed25519');
const other = generateKeyPairSync('ed25519');

const hash = b =>
  createHash('sha256').update(b).digest('hex');

const approvalId =
  '18830000-2497-4000-8000-202612120001';

const now =
  Date.parse('2026-12-12T03:00:00.000Z');

function fixture(change={}) {
  const value = {
    schema:SCHEMA,
    approvalId,
    controlRepository:
      'ansqhd5774-Choi/zgmini-pc-control',
    controlSha:'a'.repeat(40),
    approvalIssue:1883,
    actor:'ansqhd5774-Choi',
    scope:'COMPANY_RPO_STORED_PUBLICATION',
    sourceSha:'b'.repeat(40),
    manifestSha256:'c'.repeat(64),
    scopeSha256:'d'.repeat(64),
    configSha256:'e'.repeat(64),
    issuedAt:'2026-12-12T02:00:00.000Z',
    expiresAt:'2026-12-12T04:00:00.000Z',
    ...change
  };

  const evidenceBytes = encodeAdmission(value);

  return {
    evidenceBytes,
    signature:sign(
      null,evidenceBytes,keys.privateKey
    ),
    trustedPublicKey:keys.publicKey,
    expectedKeySha256:hash(
      keys.publicKey.export({
        type:'spki',format:'der'
      })
    ),
    expected:Object.fromEntries([
      'controlSha','sourceSha',
      'manifestSha256','scopeSha256',
      'configSha256'
    ].map(k=>[k,value[k]])),
    revocationState:{
      status:'VERIFIED',
      checkedAt:'2026-12-12T02:59:00.000Z',
      validUntil:'2026-12-12T03:05:00.000Z',
      revokedApprovalIds:[]
    },
    now
  };
}

function check(input,status) {
  const result =
    verifyCompanyRpoAdmission(input);

  assert.equal(result.status,status);

  assert.equal(
    result.evidenceVerified,
    status==='EVIDENCE_VERIFIED'
  );

  assert.equal(result.publicationAllowed,false);
}

test('01 valid signed evidence is not publication authority',()=>{
  check(fixture(),'EVIDENCE_VERIFIED');
});

test('02 missing evidence',()=>{
  check({},'INVALID_EVIDENCE');
});

test('03 forged signature',()=>{
  const f=fixture();
  f.signature=sign(
    null,f.evidenceBytes,other.privateKey
  );
  check(f,'SIGNATURE_INVALID');
});

test('04 altered evidence',()=>{
  const f=fixture();
  f.evidenceBytes=Buffer.from(
    f.evidenceBytes.toString().replace(
      '"approvalIssue":1883',
      '"approvalIssue":1884'
    )
  );
  check(f,'SIGNATURE_INVALID');
});

test('05 wrong public key',()=>{
  const f=fixture();
  f.trustedPublicKey=other.publicKey;
  check(f,'TRUST_KEY_MISMATCH');
});

test('06 missing pinned fingerprint',()=>{
  const f=fixture();
  delete f.expectedKeySha256;
  check(f,'TRUST_KEY_REQUIRED');
});

test('07 wrong actor',()=>{
  check(fixture({
    actor:'unapproved'
  }),'INVALID_ADMISSION_SCOPE');
});

test('08 wrong repository',()=>{
  check(fixture({
    controlRepository:'other/repo'
  }),'INVALID_ADMISSION_SCOPE');
});

test('09 wrong scope',()=>{
  check(fixture({
    scope:'EMPLOYMENT_R6'
  }),'INVALID_ADMISSION_SCOPE');
});

for(const field of [
  'controlSha','sourceSha',
  'manifestSha256','scopeSha256',
  'configSha256'
]) {
  test('binding mismatch '+field,()=>{
    const f=fixture();
    f.expected[field]='f'.repeat(
      f.expected[field].length
    );
    check(f,'ADMISSION_BINDING_MISMATCH');
  });
}

test('15 expired approval',()=>{
  const f=fixture();
  f.now=Date.parse(
    '2026-12-12T04:00:00.000Z'
  );
  check(f,'APPROVAL_EXPIRED');
});

test('16 future approval',()=>{
  const f=fixture();
  f.now=Date.parse(
    '2026-12-12T01:59:59.000Z'
  );
  check(f,'APPROVAL_NOT_YET_VALID');
});

test('17 reversed lifetime',()=>{
  check(fixture({
    expiresAt:'2026-12-12T01:00:00.000Z'
  }),'INVALID_LIFETIME');
});

test('18 revoked approval',()=>{
  const f=fixture();
  f.revocationState.revokedApprovalIds=[
    approvalId
  ];
  check(f,'APPROVAL_REVOKED');
});

test('19 missing revocation state',()=>{
  const f=fixture();
  delete f.revocationState;
  check(f,'REVOCATION_STATE_UNVERIFIED');
});

test('20 stale revocation state',()=>{
  const f=fixture();
  f.revocationState.validUntil=
    '2026-12-12T03:00:00.000Z';
  check(f,'REVOCATION_STATE_UNVERIFIED');
});

test('21 future revocation check',()=>{
  const f=fixture();
  f.revocationState.checkedAt=
    '2026-12-12T03:01:00.000Z';
  check(f,'REVOCATION_STATE_UNVERIFIED');
});

test('22 duplicate signed JSON key',()=>{
  const f=fixture();

  f.evidenceBytes=Buffer.from(
    '{"actor":"unapproved",'+
    f.evidenceBytes.toString().slice(1)
  );

  f.signature=sign(
    null,f.evidenceBytes,keys.privateKey
  );

  check(f,'INVALID_EVIDENCE');
});

test('23 malformed revocation list',()=>{
  const f=fixture();
  f.revocationState.revokedApprovalIds=[
    'invalid'
  ];
  check(f,'REVOCATION_STATE_UNVERIFIED');
});

test('24 revocation predates approval',()=>{
  const f=fixture();
  f.revocationState.checkedAt=
    '2026-12-12T01:59:00.000Z';
  check(f,'REVOCATION_STATE_UNVERIFIED');
});

test('25 self-selected trust is not operational authority',()=>{
  const f=fixture();

  f.trustedPublicKey=other.publicKey;

  f.expectedKeySha256=hash(
    other.publicKey.export({
      type:'spki',format:'der'
    })
  );

  f.signature=sign(
    null,f.evidenceBytes,other.privateKey
  );

  check(f,'EVIDENCE_VERIFIED');
});

test('26 invalid clock',()=>{
  const f=fixture();
  f.now=NaN;
  check(f,'INVALID_LIFETIME');
});
