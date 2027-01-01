// Proves each rule in scripts/check-issue-templates.mjs fires: every broken fixture folder must make the check
// exit 1 with an error naming the broken file, and the valid folders must pass with exit 0.
//
// Run: node --test test/

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(root, "scripts", "check-issue-templates.mjs");
const fixtures = join(root, "test", "fixtures");

function check(dir) {
  const env = { ...process.env };
  delete env.ISSUE_TYPES; // use the script's default org issue types
  const r = spawnSync(process.execPath, [script, dir], { cwd: root, env, encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

function assertFails(fixture, file, message) {
  const r = check(join(fixtures, fixture));
  assert.equal(r.code, 1, `expected exit 1 for ${fixture}, got ${r.code}\n${r.out}${r.err}`);
  const line = r.err.split("\n").find((l) => l.includes(`test/fixtures/${fixture}/${file}:`) && message.test(l));
  assert.ok(line, `expected an error naming ${fixture}/${file} matching ${message}, got:\n${r.err}`);
}

test("valid fixture set passes", () => {
  const r = check(join(fixtures, "valid"));
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^OK: 3 issue form\/template file\(s\)/);
});

test("the repo's own issue templates pass", () => {
  const r = check(join(root, ".github", "ISSUE_TEMPLATE"));
  assert.equal(r.code, 0, r.err);
});

const cases = [
  ["invalid YAML", "invalid-yaml", "form.yml", /invalid YAML:/],
  ["form that is not a mapping", "form-not-mapping", "form.yml", /an issue form must be a YAML mapping/],
  ["form missing name", "missing-name", "form.yml", /missing or empty "name"/],
  ["form missing description", "missing-description", "form.yml", /missing or empty "description"/],
  ["form with empty body", "empty-body", "form.yml", /"body" must be a non-empty list/],
  ["unknown field type", "unknown-field-type", "form.yml", /body\[0\] has unknown type "textbox"/],
  ["field missing id", "missing-id", "form.yml", /body\[0\] is missing an "id"/],
  ["id with bad characters", "bad-id", "form.yml", /id "my field\.1" may only contain letters, digits/],
  ["duplicate id", "duplicate-id", "form.yml", /body\[1\] id "summary" duplicates body\[0\]/],
  ["field missing label", "missing-label", "form.yml", /body\[0\] \(summary\) needs attributes\.label/],
  ["dropdown with empty options", "empty-options", "form.yml", /needs a non-empty attributes\.options list/],
  ["markdown-only body", "markdown-only", "form.yml", /must contain at least one field that is not markdown/],
  ["form with unknown issue type", "unknown-issue-type", "form.yml", /type "Chore" is not one of the org's issue types/],
  ["markdown template without front matter", "md-no-front-matter", "template.md", /missing YAML front matter/],
  ["markdown template without type", "md-no-type", "template.md", /front matter is missing "type"/],
  ["markdown template with unknown type", "md-unknown-type", "template.md", /type "Chore" is not one of/],
  ["config.yml non-boolean blank_issues_enabled", "config-blank-not-boolean", "config.yml", /blank_issues_enabled must be true or false, not "yes"/],
  ["config.yml non-https contact link", "config-http-link", "config.yml", /url "http:\/\/example\.com" must be an https URL/],
  ["config.yml contact link missing about", "config-link-missing-about", "config.yml", /contact_links\[0\] is missing "about"/],
];

for (const [name, fixture, file, message] of cases) {
  test(`fails: ${name}`, () => assertFails(fixture, file, message));
}

test("fails: folder with no templates", () => {
  const r = check(join(fixtures, "empty"));
  assert.equal(r.code, 1, r.out + r.err);
  assert.match(r.err, /test\/fixtures\/empty: no issue forms or templates found/);
});

test("exits 2 when the folder cannot be read", () => {
  const r = check(join(fixtures, "does-not-exist"));
  assert.equal(r.code, 2);
  assert.match(r.err, /Cannot read .*does-not-exist/);
});
