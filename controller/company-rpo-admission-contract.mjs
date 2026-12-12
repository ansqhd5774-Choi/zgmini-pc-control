import {
  createHash,
  createPublicKey,
  verify
} from 'node:crypto';

// Pure signature and lifecycle contract.
// The trusted public key, current revocation state and clock
// must come from the protected receiver, not request data.
// This module is not a production admission adapter.

export const SCHEMA =
  'ZGMINI_COMPANY_RPO_ADMISSION_V1';

const REPO =
  'ansqhd5774-Choi/zgmini-pc-control';

const ACTOR = 'ansqhd5774-Choi';

const SCOPE =
  'COMPANY_RPO_STORED_PUBLICATION';

const SHA40 = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const fields = Object.freeze([
  'schema',
  'approvalId',
  'controlRepository',
  'controlSha',
  'approvalIssue',
  'actor',
  'scope',
  'sourceSha',
  'manifestSha256',
  'scopeSha256',
  'configSha256',
  'issuedAt',
  'expiresAt'
]);

const deny = status => ({
  status,
  evidenceVerified:false,
  publicationAllowed:false
});

const hash = bytes =>
  createHash('sha256').update(bytes).digest('hex');

function exact(value,keys) {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every(k=>Object.hasOwn(value,k));
}

function validHash(value,pattern) {
  return typeof value === 'string' &&
    pattern.test(value);
}

function timestamp(value) {
  if (typeof value !== 'string') return NaN;

  const ms = Date.parse(value);

  if (!Number.isFinite(ms)) return NaN;

  return new Date(ms).toISOString() === value
    ? ms
    : NaN;
}

function canonical(value) {
  return Buffer.from(JSON.stringify(
    Object.fromEntries(
      fields.map(k=>[k,value[k]])
    )
  )+'\n','utf8');
}

export function encodeAdmission(value) {
  if (!exact(value,fields))
    throw Error('INVALID_ADMISSION_FIELDS');

  return canonical(value);
}

export function verifyCompanyRpoAdmission({
  evidenceBytes,
  signature,
  trustedPublicKey,
  expectedKeySha256,
  expected,
  revocationState,
  now
} = {}) {
  try {
    if (!Buffer.isBuffer(evidenceBytes) ||
        evidenceBytes.length === 0 ||
        evidenceBytes.length > 16384 ||
        !Buffer.isBuffer(signature) ||
        signature.length !== 64)
      return deny('INVALID_EVIDENCE');

    if (!validHash(expectedKeySha256,SHA256))
      return deny('TRUST_KEY_REQUIRED');

    let key;

    try {
      key = trustedPublicKey?.type === 'public'
        ? trustedPublicKey
        : createPublicKey(trustedPublicKey);
    } catch {
      return deny('TRUST_KEY_REQUIRED');
    }

    if (key.asymmetricKeyType !== 'ed25519' ||
        hash(key.export({
          type:'spki',format:'der'
        })) !== expectedKeySha256)
      return deny('TRUST_KEY_MISMATCH');

    if (!verify(null,evidenceBytes,key,signature))
      return deny('SIGNATURE_INVALID');

    let value;

    try {
      value = JSON.parse(new TextDecoder(
        'utf-8',{fatal:true,ignoreBOM:true}
      ).decode(evidenceBytes));
    } catch {
      return deny('INVALID_EVIDENCE');
    }

    // Exact canonical bytes reject duplicate keys,
    // alternate encodings and unrecognized fields.
    if (!exact(value,fields) ||
        !canonical(value).equals(evidenceBytes))
      return deny('INVALID_EVIDENCE');

    if (value.schema !== SCHEMA ||
        value.controlRepository !== REPO ||
        value.actor !== ACTOR ||
        value.scope !== SCOPE ||
        !validHash(value.approvalId,UUID) ||
        !validHash(value.controlSha,SHA40) ||
        !validHash(value.sourceSha,SHA40) ||
        !Number.isSafeInteger(value.approvalIssue) ||
        value.approvalIssue <= 0 ||
        ![
          value.manifestSha256,
          value.scopeSha256,
          value.configSha256
        ].every(x=>validHash(x,SHA256)))
      return deny('INVALID_ADMISSION_SCOPE');

    if (!exact(expected,[
      'controlSha','sourceSha',
      'manifestSha256','scopeSha256',
      'configSha256'
    ]) ||
      Object.keys(expected).some(
        k=>expected[k]!==value[k]
      ))
      return deny('ADMISSION_BINDING_MISMATCH');

    const issued = timestamp(value.issuedAt);
    const expires = timestamp(value.expiresAt);

    if (!Number.isSafeInteger(now) ||
        !Number.isFinite(issued) ||
        !Number.isFinite(expires) ||
        expires <= issued)
      return deny('INVALID_LIFETIME');

    if (now < issued)
      return deny('APPROVAL_NOT_YET_VALID');

    if (now >= expires)
      return deny('APPROVAL_EXPIRED');

    if (!exact(revocationState,[
      'status','checkedAt','validUntil',
      'revokedApprovalIds'
    ]) ||
        revocationState.status !== 'VERIFIED' ||
        !Array.isArray(
          revocationState.revokedApprovalIds
        ))
      return deny('REVOCATION_STATE_UNVERIFIED');

    const checked =
      timestamp(revocationState.checkedAt);

    const validUntil =
      timestamp(revocationState.validUntil);

    const revoked =
      revocationState.revokedApprovalIds;

    if (!Number.isFinite(checked) ||
        !Number.isFinite(validUntil) ||
        checked < issued ||
        checked > now ||
        validUntil <= checked ||
        now >= validUntil ||
        [...revoked].some(
          x=>!validHash(x,UUID)
        ) ||
        new Set(revoked).size !== revoked.length)
      return deny('REVOCATION_STATE_UNVERIFIED');

    if (revoked.includes(value.approvalId))
      return deny('APPROVAL_REVOKED');

    return {
      status:'EVIDENCE_VERIFIED',
      evidenceVerified:true,
      approvalId:value.approvalId,
      evidenceSha256:hash(evidenceBytes),
      sourceSha:value.sourceSha,
      manifestSha256:value.manifestSha256,
      scopeSha256:value.scopeSha256,
      configSha256:value.configSha256,
      publicationAllowed:false
    };
  } catch {
    return deny('INVALID_ADMISSION_INPUT');
  }
}
