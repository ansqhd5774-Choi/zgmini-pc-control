import {createHash} from 'node:crypto';

const REPO = 'ansqhd5774-Choi/zgmini-pc-control';
const OWNER = 'ansqhd5774-Choi';
const REPO_ID = 1442936296;
const OWNER_ID = 327938088;

export const SCHEMA =
  'ZGMINI_COMPANY_RPO_OWNER_GRANT_V1';

const hash = value =>
  createHash('sha256').update(value).digest('hex');

const id = value =>
  Number.isSafeInteger(value) && value > 0;

const sha = (value,length) =>
  typeof value === 'string' &&
  value.length === length &&
  /^[a-f0-9]+$/.test(value);

const exact = (value,keys) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every(k=>Object.hasOwn(value,k));

const fields = Object.freeze([
  'schema',
  'scope',
  'sourceSha',
  'manifestSha256',
  'scopeSha256',
  'configSha256',
  'notBefore',
  'notAfter'
]);

const bindingFields = Object.freeze([
  'sourceSha',
  'manifestSha256',
  'scopeSha256',
  'configSha256'
]);

const out = (status,extra={}) =>
  Object.freeze({
    status,
    ...extra,
    publicationAllowed:false
  });

function time(value) {
  if(typeof value !== 'string') return NaN;

  const ms = Date.parse(value);

  if(!Number.isFinite(ms)) return NaN;

  return new Date(ms).toISOString()
    .replace('.000Z','Z') === value
      ? ms : NaN;
}

export function encodeOwnerGrant(value) {
  if(!exact(value,fields))
    throw Error('INVALID_GRANT_FIELDS');

  return JSON.stringify(
    Object.fromEntries(
      fields.map(k=>[k,value[k]])
    )
  );
}

export function inspectOwnerGrant({
  pin,repository,issue,comment,expected,now
}={}) {
  try {
    if(!exact(pin,[
      'issueNumber','commentId','bodySha256'
    ]) ||
      !id(pin.issueNumber) ||
      !id(pin.commentId) ||
      !sha(pin.bodySha256,64) ||
      !Number.isSafeInteger(now))
      return out('INVALID_PIN');

    if(repository?.id !== REPO_ID ||
      repository.full_name !== REPO ||
      repository.private !== true ||
      repository.owner?.id !== OWNER_ID ||
      repository.owner?.login !== OWNER)
      return out('REPOSITORY_MISMATCH');

    const issueUrl =
      'https://api.github.com/repos/'+REPO+
      '/issues/'+pin.issueNumber;

    if(issue?.number !== pin.issueNumber ||
      issue.url !== issueUrl ||
      issue.state !== 'open' ||
      issue.pull_request)
      return out('APPROVAL_NOT_ACTIVE');

    if(comment?.id !== pin.commentId ||
      comment.issue_url !== issueUrl ||
      comment.user?.id !== OWNER_ID ||
      comment.user?.login !== OWNER ||
      comment.user?.type !== 'User' ||
      comment.author_association !== 'OWNER' ||
      comment.performed_via_github_app !== null)
      return out('OWNER_PROVENANCE_MISMATCH');

    const created = time(comment.created_at);

    if(!Number.isFinite(created) ||
      created > now ||
      comment.updated_at !== comment.created_at)
      return out('APPROVAL_EDITED_OR_INVALID_TIME');

    if(typeof comment.body !== 'string' ||
      Buffer.byteLength(comment.body,'utf8') > 16384 ||
      hash(comment.body) !== pin.bodySha256)
      return out('APPROVAL_BODY_MISMATCH');

    let grant;

    try {
      grant = JSON.parse(comment.body);

      if(encodeOwnerGrant(grant) !== comment.body)
        return out('INVALID_GRANT');
    } catch {
      return out('INVALID_GRANT');
    }

    if(grant.schema !== SCHEMA ||
      grant.scope !== 'COMPANY_RPO_STORED_PUBLICATION' ||
      !sha(grant.sourceSha,40) ||
      ![
        grant.manifestSha256,
        grant.scopeSha256,
        grant.configSha256
      ].every(v=>sha(v,64)))
      return out('INVALID_GRANT_SCOPE');

    if(!exact(expected,bindingFields) ||
      bindingFields.some(k=>grant[k]!==expected[k]))
      return out('GRANT_BINDING_MISMATCH');

    const start = time(grant.notBefore);
    const end = time(grant.notAfter);

    if(!Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < created ||
      end <= start)
      return out('INVALID_GRANT_LIFETIME');

    if(now < start || now >= end)
      return out('GRANT_NOT_CURRENT');

    return out('OWNER_GRANT_OBSERVED',{
      issueNumber:pin.issueNumber,
      commentId:pin.commentId,
      bodySha256:pin.bodySha256,
      sourceSha:grant.sourceSha,
      manifestSha256:grant.manifestSha256,
      scopeSha256:grant.scopeSha256,
      configSha256:grant.configSha256,
      notAfter:grant.notAfter
    });
  } catch {
    return out('INVALID_EVIDENCE');
  }
}

// Read-only candidate. The adapter, pin, expected values
// and clock must originate from a protected runtime.
// Successful observation never grants publication.
export async function collectOwnerGrant({
  pin,expected,getJson,clock
}={}) {
  try {
    if(!exact(pin,[
      'issueNumber','commentId','bodySha256'
    ]) ||
      !id(pin.issueNumber) ||
      !id(pin.commentId) ||
      !sha(pin.bodySha256,64) ||
      !exact(expected,bindingFields) ||
      typeof getJson !== 'function' ||
      typeof clock !== 'function')
      return out('INVALID_COLLECTOR_INPUT');

    const fixedPin = Object.freeze({...pin});
    const fixedExpected = Object.freeze({...expected});

    const root = 'repos/'+REPO;
    const paths = [
      root,
      root+'/issues/'+fixedPin.issueNumber,
      root+'/issues/comments/'+fixedPin.commentId
    ];

    const observe = async()=>{
      const [repository,issue,comment] =
        await Promise.all(
          paths.map(p=>getJson(p))
        );

      return inspectOwnerGrant({
        pin:fixedPin,
        expected:fixedExpected,
        repository,issue,comment,
        now:clock()
      });
    };

    const first = await observe();

    if(first.status !== 'OWNER_GRANT_OBSERVED')
      return first;

    const second = await observe();

    if(second.status !== 'OWNER_GRANT_OBSERVED')
      return second;

    if(JSON.stringify(first)!==JSON.stringify(second))
      return out('EVIDENCE_CHANGED_DURING_READ');

    return out('OWNER_GRANT_READBACK_VERIFIED',{
      ...Object.fromEntries(
        Object.entries(second).filter(
          ([k])=>!['status','publicationAllowed'].includes(k)
        )
      )
    });
  } catch {
    return out('GITHUB_EVIDENCE_UNAVAILABLE');
  }
}
