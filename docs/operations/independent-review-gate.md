# Scoped independent review verifier

This is an optional evidence verifier for work whose existing policy explicitly requires independent review. It is not a global merge gate, does not grant operational authorization, and must not be registered as a new required check. No automatic review-event workflow is installed. The existing verifier rejects self approval, bots, stale heads and eligible changes requested; API errors remain errors. Ordinary PRs follow the actual repository rules and scoped owner authorization. Existing A/B/C contracts remain unchanged.
