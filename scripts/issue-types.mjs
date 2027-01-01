// The org's issue types that the issue forms and templates may name in `type:`.
// Mirrors `gh api orgs/expertnetwork-sales/issue-types`; scripts/check-issue-types.mjs checks it weekly.
export const DEFAULT_ISSUE_TYPES = ["Task", "Bug", "Feature", "Initiative", "Epic"];
