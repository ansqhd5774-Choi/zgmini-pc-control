import fs from 'node:fs';

const API = 'https://api.github.com';
const ELIGIBLE_ASSOCIATIONS = new Set(['OWNER', 'COLLABORATOR', 'MEMBER']);

export function assessReviews({author, headSha, reviews}) {
  if (!author || !headSha || !Array.isArray(reviews)) {
    return {approved:false, code:'INDEPENDENT_REVIEW_CONTEXT_INVALID', reviewer:null};
  }

  const latestByReviewer = new Map();
  for (const review of reviews) {
    const login = review?.user?.login;
    const submittedAt = review?.submitted_at;
    if (typeof login !== 'string' || !login || typeof submittedAt !== 'string') continue;
    const reviewerKey = login.toLowerCase();
    const previous = latestByReviewer.get(reviewerKey);
    if (!previous || submittedAt >= previous.submitted_at) latestByReviewer.set(reviewerKey, review);
  }

  const eligible = [...latestByReviewer.entries()]
    .filter(([login]) => login.toLowerCase() !== author.toLowerCase())
    .filter(([login]) => !login.toLowerCase().endsWith('[bot]'))
    .filter(([, review]) => ELIGIBLE_ASSOCIATIONS.has(String(review.author_association || '').toUpperCase()));

  if (eligible.some(([, review]) => review.state === 'CHANGES_REQUESTED')) {
    return {approved:false, code:'INDEPENDENT_REVIEW_CHANGES_REQUESTED', reviewer:null};
  }
  for (const [login, review] of eligible) {
    if (review.state === 'APPROVED' && review.commit_id === headSha) {
      return {approved:true, code:'INDEPENDENT_REVIEW_APPROVED', reviewer:login};
    }
  }
  return {approved:false, code:'INDEPENDENT_REVIEW_REQUIRED', reviewer:null};
}

async function githubJson(url, token) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28'
    }
  });
  if (!response.ok) throw new Error(`GITHUB_API_READ_FAILED_${response.status}`);
  return response.json();
}

async function allReviews(repo, number, token) {
  const results = [];
  let url = `${API}/repos/${repo}/pulls/${number}/reviews?per_page=100&page=1`;
  while (url) {
    const response = await fetch(url, {
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${token}`,
        'x-github-api-version': '2022-11-28'
      }
    });
    if (!response.ok) throw new Error(`GITHUB_REVIEW_READ_FAILED_${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length > 100) throw new Error('GITHUB_REVIEW_RESPONSE_INVALID');
    results.push(...rows);
    const link = response.headers.get('link') || '';
    const next = link.split(',').map(x => x.trim()).find(x => /rel="next"/.test(x));
    url = next?.match(/<([^>]+)>/)?.[1] || '';
    if (results.length > 10000) throw new Error('GITHUB_REVIEW_PAGE_LIMIT');
  }
  return results;
}

export async function runGate({event, repo, token, request=githubJson, reviewReader=allReviews}) {
  const pr = event?.pull_request;
  const number = pr?.number ?? Number(event?.inputs?.pr_number);
  if (!Number.isInteger(number) || number < 1 || !repo || !token) throw new Error('INDEPENDENT_REVIEW_EVENT_INVALID');

  const current = await request(`${API}/repos/${repo}/pulls/${number}`, token);
  if (current?.base?.ref !== 'main' || current?.state !== 'open') {
    return {approved:false, code:'INDEPENDENT_REVIEW_SCOPE_INVALID'};
  }
  const reviews = await reviewReader(repo, number, token);
  return {
    ...assessReviews({
      author:current.user?.login,
      headSha:current.head?.sha,
      reviews
    }),
    headSha:current.head?.sha
  };
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) throw new Error('INDEPENDENT_REVIEW_EVENT_PATH_MISSING');
  const event = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
  const result = await runGate({event, repo, token});
  if (result.approved) {
    process.stdout.write(`INDEPENDENT_REVIEW_APPROVED reviewer=${result.reviewer} head=${result.headSha.slice(0,12)}\\n`);
    return;
  }
  process.stderr.write(`${result.code} head=${result.headSha?.slice(0,12) || 'unknown'}\\n`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch(error => {
    process.stderr.write(`INDEPENDENT_REVIEW_GATE_ERROR ${error.message}\\n`);
    process.exitCode = 1;
  });
}
