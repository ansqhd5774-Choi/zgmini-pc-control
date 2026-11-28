# Independent PR Approval Gate — eligibility contract

The approval gate accepts only the latest review per GitHub login when all of these hold:

1. Reviewer is not the PR author.
2. Reviewer is not a bot account.
3. Review `author_association` is one of `OWNER`, `COLLABORATOR`, or `MEMBER`.
4. Latest review state is `APPROVED`.
5. Approval commit SHA equals the current PR HEAD SHA.
6. No eligible reviewer has a latest `CHANGES_REQUESTED` review.
7. GitHub review API read failures fail closed.

Public contributors without a collaborator/member/owner association are not treated as eligible approvers. A COMMENTED review is not approval.

The source gate is not itself a repository merge rule. It must be merged and then added to the active main Ruleset as a required status check, together with the PR and one-approval rules. Do not self-approve or bypass.
