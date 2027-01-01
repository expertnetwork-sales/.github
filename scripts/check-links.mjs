#!/usr/bin/env node
// Checks that every https link in the org's public pages still answers 200.
//
// Usage: node scripts/check-links.mjs [file ...]
// Default files: profile/README.md, SECURITY.md, README.md and .github/ISSUE_TEMPLATE/config.yml.
//
// Each link is fetched with GET (redirects followed, 20 s timeout, one retry on a network error or 5xx).
// A link that does not end at a 2xx status is an error naming the file, line and link.
// github.com links are the one exception: GitHub answers 404 for a private repository or organization page,
// so a members-only link looks broken to an anonymous check. Those (and GitHub's 429 rate limit) are warnings.
// Any site's 403 or 429 is a warning too: bot protection (our own sites run behind Cloudflare) refuses
// GitHub's runners while the page works in a browser. 404, 410, other 4xx, 5xx and network errors still fail.

import { readFileSync } from "node:fs";

const DEFAULT_FILES = ["profile/README.md", "SECURITY.md", "README.md", ".github/ISSUE_TEMPLATE/config.yml"];
const files = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_FILES;
const TIMEOUT_MS = 20_000;

// file -> [{ url, line }], and url -> first place it was seen
const places = new Map();
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (e) {
    console.error(`::error file=${file}::cannot read ${file}: ${e.message}`);
    process.exitCode = 1;
    continue;
  }
  text.split("\n").forEach((lineText, i) => {
    for (const m of lineText.matchAll(/https:\/\/[^\s<>()\[\]"'`]+/g)) {
      const url = m[0].replace(/[.,;:!?*_]+$/, "");
      if (!places.has(url)) places.set(url, []);
      places.get(url).push({ file, line: i + 1 });
    }
  });
}

async function fetchStatus(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": "link-check (github.com/expertnetwork-sales/.github)" },
      });
      await res.body?.cancel();
      last = String(res.status);
      if (res.status < 500) return last;
    } catch (e) {
      last = e.cause?.code ?? e.name ?? "network error";
    }
  }
  return last;
}

const urls = [...places.keys()];
const results = await Promise.all(urls.map(async (url) => [url, await fetchStatus(url)]));

let errors = 0;
let warnings = 0;
for (const [url, status] of results) {
  const ok = /^2\d\d$/.test(status);
  const where = places.get(url);
  if (ok) {
    console.log(`ok   ${status} ${url}`);
    continue;
  }
  const github = new URL(url).hostname === "github.com";
  const refused = status === "403" || status === "429";
  const soft = refused || (github && status === "404");
  for (const { file, line } of where) {
    const note = !soft
      ? `${url} answered ${status}, not 200`
      : refused
        ? `${url} answered ${status}: the site refused an automated check, so it was not checked`
        : `${url} answered ${status} (GitHub answers 404 for private pages, so this may be members-only)`;
    console.log(`::${soft ? "warning" : "error"} file=${file},line=${line}::${file}:${line}: ${note}`);
  }
  if (soft) warnings++;
  else errors++;
}

console.log(`\n${urls.length} link(s) in ${files.join(", ")}: ${urls.length - errors - warnings} ok, ${warnings} warning(s), ${errors} broken.`);
if (errors > 0) process.exitCode = 1;
