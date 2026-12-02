// Metadata-only routing for a handoff Issue created by a verified workflow_run.
// A GITHUB_TOKEN-created Issues event does not start another workflow, so the
// producer must persist its routing receipt in the same isolated CI job.
import {prepareHandoff} from './route.mjs';
import {MAX_HANDOFF_INVENTORY_ISSUES} from './pc-result-to-incident.mjs';

const REPOSITORY = 'ansqhd5774-Choi/zgmini-pc-control';
const OWNER = 'ansqhd5774-Choi';
const BOT = 'github-actions[bot]';
const positive = n => Number.isSafeInteger(n) && n > 0;
function stop(code) { throw new Error(`HANDOFF_BOT_DIRECT_ROUTE_${code}`); }

export async function routeVerifiedBotIssue(prepared, issueNumber, {
  readIssue, listHandoffs, listIssueComments, postIssueComment, addIssueLabel
}) {
  if (!prepared || prepared.state !== 'READY_TO_ENQUEUE' ||
      typeof prepared.body !== 'string' || !positive(issueNumber) ||
      [readIssue,listHandoffs,listIssueComments,postIssueComment,addIssueLabel]
        .some(fn => typeof fn !== 'function')) stop('INPUT_INVALID');
  const verified = await readIssue(issueNumber);
  if (verified?.repository !== REPOSITORY || verified.number !== issueNumber ||
      verified.user?.login !== BOT ||
      verified.title !== `agent-handoff ${prepared.incidentId}` ||
      verified.body !== prepared.body ||
      !verified.labels?.some(label => label.name === 'agent-handoff')) {
    stop('BOT_ISSUE_READBACK_STOP');
  }
  // A resolved Incident must never gain a fresh HANDOFF_ROUTED receipt.
  if (verified.state === 'closed') stop('BOT_ISSUE_CLOSED_STOP');
  const inventory = await listHandoffs();
  if (inventory?.repository !== REPOSITORY || inventory.complete !== true ||
      !Array.isArray(inventory.issues) || inventory.issues.length > MAX_HANDOFF_INVENTORY_ISSUES)
    stop('INVENTORY_INCOMPLETE');
  const earlier = inventory.issues.filter(item =>
    item?.repository === REPOSITORY && positive(item.number) &&
    item.number < issueNumber && !item.pull_request &&
    [OWNER,BOT].includes(item.user?.login) &&
    item.labels?.some(label => label.name === 'agent-handoff') &&
    typeof item.body === 'string').map(item => item.body);
  const outcome = prepareHandoff(verified.body, earlier);
  const duplicate = outcome.state === 'DUPLICATE_REUSED';
  const marker = duplicate ? 'HANDOFF_DUPLICATE_REUSED' : 'HANDOFF_ROUTED';
  const stateLabel = duplicate ? 'handoff-duplicate' : 'handoff-agent-pending';
  // A duplicate and a pending repair are mutually exclusive dispositions.
  // Do not silently add a new label to an inconsistent existing Issue.
  const oppositeLabel = duplicate ? 'handoff-agent-pending' : 'handoff-duplicate';
  const assertExclusiveLabel = issue => {
    if (issue?.labels?.some(label => label.name === oppositeLabel))
      stop('ROUTE_LABEL_CONFLICT_STOP');
  };
  assertExclusiveLabel(verified);
  const lines = duplicate
    ? ['HANDOFF_DUPLICATE_REUSED', `fingerprint: ${outcome.fingerprint}`,
      'newAgentDispatches: 0', 'PC retries: 0']
    : ['HANDOFF_ROUTED', `incidentId: ${outcome.incidentId}`,
      `fingerprint: ${outcome.fingerprint}`, `role: ${outcome.role}`,
      `state: ${outcome.state}`, `checkpoint: ${outcome.checkpoint}`,
      'PC retries: 0', 'operationalWrites: 0',
      'Automatic AI execution and original ChatGPT conversation wake-up: NOT_CONFIGURED'];
  const receipt = lines.join('\n');
  const hasReceipt = async () => {
    const comments = await listIssueComments(issueNumber);
    if (!Array.isArray(comments) || comments.length > 400)
      stop('COMMENT_INVENTORY_INCOMPLETE');
    // A competing bot route receipt on the same Issue is not an empty ledger.
    // Never append a second "success" marker or accept an ambiguous duplicate.
    // Unrelated human discussion and other bot comments remain untouched.
    const routes = comments.filter(item =>
      item?.user?.login === BOT && typeof item.body === 'string' &&
      (item.body.startsWith('HANDOFF_ROUTED\n') ||
       item.body.startsWith('HANDOFF_DUPLICATE_REUSED\n')));
    const expectedIssueUrl =
      `https://api.github.com/repos/${REPOSITORY}/issues/${issueNumber}`;
    if (routes.length > 1 || routes.some(item =>
      item.issue_url !== expectedIssueUrl || item.body !== receipt))
      stop('ROUTE_RECEIPT_CONFLICT_STOP');
    return routes.length === 1;
  };
  const existed = await hasReceipt();
  if (!existed) {
    let confirmed=false;
    try { await postIssueComment(issueNumber, receipt); }
    catch {
      // An ambiguous POST must be reconciled by readback, never blindly retried.
      confirmed=await hasReceipt();
      if (!confirmed) stop('COMMENT_POST_OUTCOME_UNKNOWN');
    }
    // The exact receipt verified in reconciliation is already a post-write readback.
    if (!confirmed && !await hasReceipt()) stop('COMMENT_READBACK_STOP');
  }
  const current = await readIssue(issueNumber);
  if (current?.repository !== REPOSITORY || current.number !== issueNumber ||
      current.body !== prepared.body || current.user?.login !== BOT ||
      current.title !== `agent-handoff ${prepared.incidentId}` ||
      !current.labels?.some(label => label.name === 'agent-handoff'))
    stop('ISSUE_DRIFT_STOP');
  assertExclusiveLabel(current);
  // A coordinator can close the Issue after the receipt readback. Do not
  // append a pending-agent label to an already disposed historic Incident.
  if (current.state === 'closed') stop('BOT_ISSUE_CLOSED_STOP');
  if (!current.labels?.some(label => label.name === stateLabel)) {
    const expectedLabelReadback = issue =>
      issue?.repository === REPOSITORY && issue.number === issueNumber &&
      issue.user?.login === BOT && issue.body === prepared.body &&
      issue.title === `agent-handoff ${prepared.incidentId}` &&
      issue.labels?.some(label => label.name === 'agent-handoff') &&
      issue.labels?.some(label => label.name === stateLabel);
    let after;
    try {
      await addIssueLabel(issueNumber, stateLabel);
    } catch {
      // A lost label POST response can follow a successful GitHub write.
      // Reconcile the exact Issue/label instead of repeating the POST.
      after = await readIssue(issueNumber);
      if (!expectedLabelReadback(after))
        stop('LABEL_POST_OUTCOME_UNKNOWN');
    }
    after ??= await readIssue(issueNumber);
    if (!expectedLabelReadback(after))
      stop('LABEL_READBACK_STOP');
    assertExclusiveLabel(after);
  }
  return Object.freeze({state: existed ? 'ROUTE_REUSED' : 'ROUTE_RECORDED',
    issueNumber, marker, fingerprint:outcome.fingerprint, pcOperationalWrites:0,
    automaticPcRetries:0, automaticChatWakeups:0});
}
