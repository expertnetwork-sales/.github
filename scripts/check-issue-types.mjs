#!/usr/bin/env node
// Compares the org's live issue types with scripts/issue-types.mjs, the list the issue forms are checked against.
// GitHub ignores a template's `type:` when the org renames or disables that type, so this makes it loud.
//
// Usage: GITHUB_TOKEN=... node scripts/check-issue-types.mjs [org] [repo]
// Reads `GET /orgs/{org}/issue-types` (needs the org permission "Issue types: read"). A token without it, such as
// the Actions GITHUB_TOKEN, falls back to GraphQL `repository.issueTypes`, the types enabled for {org}/{repo}.
//
// Fails when a listed type is missing or disabled; warns when the org has an enabled type the list lacks.

import { DEFAULT_ISSUE_TYPES } from "./issue-types.mjs";

const org = process.argv[2] ?? "expertnetwork-sales";
const repo = process.argv[3] ?? ".github";
const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
const api = process.env.GITHUB_API_URL ?? "https://api.github.com";

if (!token) {
  console.error("::error::Set GITHUB_TOKEN (or GH_TOKEN) to read the org's issue types.");
  process.exit(2);
}

const headers = {
  authorization: `Bearer ${token}`,
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "user-agent": "issue-type-check",
};

async function fromRest() {
  const res = await fetch(`${api}/orgs/${org}/issue-types`, { headers });
  if (res.status === 403 || res.status === 404) return undefined; // token cannot read org issue types
  if (!res.ok) throw new Error(`GET /orgs/${org}/issue-types answered ${res.status}: ${await res.text()}`);
  const types = await res.json();
  return { source: `GET /orgs/${org}/issue-types`, types: types.map((t) => ({ name: t.name, enabled: t.is_enabled !== false })) };
}

async function fromGraphql() {
  const query = `query($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) { issueTypes(first: 100) { nodes { name isEnabled } } }
  }`;
  const res = await fetch(`${api}/graphql`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ query, variables: { owner: org, name: repo } }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors || !body.data?.repository?.issueTypes) {
    throw new Error(`GraphQL repository.issueTypes failed (${res.status}): ${JSON.stringify(body.errors ?? body)}`);
  }
  const types = body.data.repository.issueTypes.nodes.map((t) => ({ name: t.name, enabled: t.isEnabled !== false }));
  return { source: `GraphQL ${org}/${repo} issueTypes`, types };
}

let live;
try {
  live = (await fromRest()) ?? (await fromGraphql());
} catch (e) {
  console.error(`::error::Cannot read the org's issue types: ${e.message}`);
  process.exit(2);
}

const enabled = new Set(live.types.filter((t) => t.enabled).map((t) => t.name));
const disabled = new Set(live.types.filter((t) => !t.enabled).map((t) => t.name));
let bad = 0;
for (const name of DEFAULT_ISSUE_TYPES) {
  if (enabled.has(name)) continue;
  bad++;
  const why = disabled.has(name) ? "is disabled" : "no longer exists (renamed or deleted?)";
  console.log(
    `::error file=scripts/issue-types.mjs::Issue type "${name}" ${why} in ${org}; GitHub ignores a template's type: "${name}". ` +
      `Live types: ${[...enabled].join(", ") || "none"}.`,
  );
}
for (const name of enabled) {
  if (!DEFAULT_ISSUE_TYPES.includes(name)) {
    console.log(`::warning file=scripts/issue-types.mjs::${org} has issue type "${name}", which scripts/issue-types.mjs does not list.`);
  }
}

console.log(`\nFrom ${live.source}: live ${[...enabled].join(", ") || "none"}; listed ${DEFAULT_ISSUE_TYPES.join(", ")}.`);
if (bad > 0) process.exit(1);
console.log("OK: every listed issue type is live and enabled.");
