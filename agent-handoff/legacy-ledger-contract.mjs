// Historical ledger identity only. Archive anchor verification remains caller-specific.
export function isLegacyLedgerVerified(issue, {number, owner, marker, requireCommentCount=false}) {
  return Boolean(issue && issue.number===number && issue.state==='open' &&
    !issue.pull_request && issue.user?.login===owner &&
    typeof issue.body==='string' && issue.body.includes(marker) &&
    (!requireCommentCount || (Number.isSafeInteger(issue.comments) && issue.comments>=0)));
}
