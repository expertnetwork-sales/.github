#!/usr/bin/env node
// Checks the organization's default issue forms and templates in .github/ISSUE_TEMPLATE.
//
// GitHub silently drops a broken form from the "New issue" chooser, so this check makes the breakage loud:
//   - *.yml / *.yaml forms (except config.yml): parse; name, description and body present; every body item has a
//     known type; every non-markdown item has an id and a label; ids are unique; `type:` is an org issue type;
//     dropdown options are unique text values and `default` is an option's index; checkbox options are mappings
//     with a label. Subfolders are skipped (GitHub ignores them).
//   - *.md templates: front matter parses and has name, about and an org issue type.
//   - config.yml: blank_issues_enabled is a boolean; each contact link has name, url (https) and about.
//   - dropdown options shaped "YYYY Qn" (such as the Initiative form's Target quarter) are not before the current
//     quarter in UTC, so a hand-kept quarter list fails CI as soon as a quarter ends (CI also runs monthly).
//
// Usage: node scripts/check-issue-templates.mjs [directory]
// The org's issue types come from ISSUE_TYPES (comma separated) or the default list below, which mirrors
// `gh api orgs/expertnetwork-sales/issue-types` (scripts/issue-types.mjs; checked weekly by check-issue-types.mjs).
// TODAY (YYYY-MM-DD, UTC) overrides the current date for the quarter rule, for testing.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parseDocument } from "yaml";
import { DEFAULT_ISSUE_TYPES } from "./issue-types.mjs";

const ISSUE_TYPES = (process.env.ISSUE_TYPES ?? DEFAULT_ISSUE_TYPES.join(","))
  .split(",")
  .map((t) => t.trim())
  .filter(Boolean);

const FIELD_TYPES = new Set(["markdown", "textarea", "input", "dropdown", "checkboxes", "upload"]);

const today = process.env.TODAY ? new Date(`${process.env.TODAY}T00:00:00Z`) : new Date();
if (Number.isNaN(today.getTime())) {
  console.error(`TODAY "${process.env.TODAY}" is not a YYYY-MM-DD date`);
  process.exit(2);
}
const CURRENT_QUARTER = { year: today.getUTCFullYear(), q: Math.floor(today.getUTCMonth() / 3) + 1 };
const QUARTER_OPTION = /^(\d{4}) Q([1-4])$/;

const dir = process.argv[2] ?? join(process.cwd(), ".github", "ISSUE_TEMPLATE");
const errors = [];

function fail(file, message) {
  errors.push(`${relative(process.cwd(), file) || file}: ${message}`);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function parseYaml(file, text) {
  const doc = parseDocument(text, { uniqueKeys: true, prettyErrors: true });
  if (doc.errors.length > 0) {
    // The first error is the cause; the rest usually follow from it.
    const more = doc.errors.length > 1 ? ` (and ${doc.errors.length - 1} more after it)` : "";
    fail(file, `invalid YAML: ${doc.errors[0].message.split("\n")[0]}${more}`);
    return undefined;
  }
  return doc.toJS();
}

function checkType(file, value) {
  if (value === undefined) return; // `type:` is optional for GitHub, but must be valid when present
  if (!ISSUE_TYPES.includes(value)) {
    fail(file, `type "${value}" is not one of the org's issue types (${ISSUE_TYPES.join(", ")})`);
  }
}

function checkForm(file, data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail(file, "an issue form must be a YAML mapping");
    return;
  }
  for (const key of ["name", "description"]) {
    if (!isNonEmptyString(data[key])) fail(file, `missing or empty "${key}"`);
  }
  checkType(file, data.type);
  if (!Array.isArray(data.body) || data.body.length === 0) {
    fail(file, `"body" must be a non-empty list`);
    return;
  }
  const ids = new Map();
  let fields = 0;
  data.body.forEach((item, i) => {
    const where = `body[${i}]`;
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      fail(file, `${where} must be a mapping`);
      return;
    }
    if (!FIELD_TYPES.has(item.type)) {
      fail(file, `${where} has unknown type "${item.type}" (expected one of ${[...FIELD_TYPES].join(", ")})`);
      return;
    }
    const attrs = item.attributes;
    if (attrs === null || typeof attrs !== "object") {
      fail(file, `${where} (${item.type}) is missing "attributes"`);
      return;
    }
    if (item.type === "markdown") {
      if (!isNonEmptyString(attrs.value)) fail(file, `${where} (markdown) needs attributes.value`);
      if (item.id !== undefined) checkId(item.id, where);
      return;
    }
    fields++;
    checkId(item.id, where);
    if (!isNonEmptyString(attrs.label)) fail(file, `${where} (${item.id ?? item.type}) needs attributes.label`);
    if (item.type === "dropdown" || item.type === "checkboxes") {
      const name = `${where} (${item.id ?? item.type})`;
      if (!Array.isArray(attrs.options) || attrs.options.length === 0) {
        fail(file, `${name} needs a non-empty attributes.options list`);
      } else if (item.type === "dropdown") {
        checkDropdownOptions(name, attrs);
        checkQuarters(attrs.options, name);
      } else {
        checkCheckboxOptions(name, attrs.options);
      }
    }
  });
  if (fields === 0) fail(file, `"body" must contain at least one field that is not markdown`);

  function checkDropdownOptions(name, attrs) {
    const seen = new Map();
    attrs.options.forEach((option, j) => {
      if (!(isNonEmptyString(option) || typeof option === "number" || typeof option === "boolean")) {
        fail(file, `${name} options[${j}] must be a non-empty text value, not ${JSON.stringify(option)}`);
        return;
      }
      const key = String(option).trim();
      if (seen.has(key)) fail(file, `${name} options[${j}] "${key}" duplicates options[${seen.get(key)}]`);
      else seen.set(key, j);
    });
    if (attrs.default !== undefined) {
      const d = attrs.default;
      if (!Number.isInteger(d) || d < 0 || d >= attrs.options.length) {
        fail(
          file,
          `${name} default ${JSON.stringify(d)} must be the index of an option (0 to ${attrs.options.length - 1})`,
        );
      }
    }
  }

  function checkQuarters(options, where) {
    const { year, q } = CURRENT_QUARTER;
    for (const option of options) {
      const m = typeof option === "string" ? option.trim().match(QUARTER_OPTION) : null;
      if (!m) continue;
      const [y, n] = [Number(m[1]), Number(m[2])];
      if (y < year || (y === year && n < q)) {
        fail(file, `${where} option "${option}" is a past quarter (the current quarter is ${year} Q${q}); remove it`);
      }
    }
  }

  function checkCheckboxOptions(name, options) {
    options.forEach((option, j) => {
      if (option === null || typeof option !== "object" || Array.isArray(option)) {
        fail(file, `${name} options[${j}] must be a mapping with a "label", not ${JSON.stringify(option)}`);
        return;
      }
      if (!isNonEmptyString(option.label)) fail(file, `${name} options[${j}] needs a "label"`);
      if (option.required !== undefined && typeof option.required !== "boolean") {
        fail(file, `${name} options[${j}] required must be true or false, not ${JSON.stringify(option.required)}`);
      }
    });
  }

  function checkId(id, where) {
    if (!isNonEmptyString(id)) {
      fail(file, `${where} is missing an "id"`);
      return;
    }
    if (!/^[A-Za-z0-9_-]+$/.test(id)) {
      fail(file, `${where} id "${id}" may only contain letters, digits, "-" and "_"`);
    }
    if (ids.has(id)) fail(file, `${where} id "${id}" duplicates body[${ids.get(id)}]`);
    else ids.set(id, where.slice(5, -1));
  }
}

function checkConfig(file, data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail(file, "config.yml must be a YAML mapping");
    return;
  }
  if (data.blank_issues_enabled !== undefined && typeof data.blank_issues_enabled !== "boolean") {
    fail(file, `blank_issues_enabled must be true or false, not ${JSON.stringify(data.blank_issues_enabled)}`);
  }
  if (data.contact_links === undefined) return;
  if (!Array.isArray(data.contact_links)) {
    fail(file, "contact_links must be a list");
    return;
  }
  data.contact_links.forEach((link, i) => {
    const where = `contact_links[${i}]`;
    if (link === null || typeof link !== "object") {
      fail(file, `${where} must be a mapping`);
      return;
    }
    for (const key of ["name", "url", "about"]) {
      if (!isNonEmptyString(link[key])) fail(file, `${where} is missing "${key}"`);
    }
    if (isNonEmptyString(link.url)) {
      let ok = false;
      try {
        ok = new URL(link.url).protocol === "https:";
      } catch {}
      if (!ok) fail(file, `${where} url "${link.url}" must be an https URL`);
    }
  });
}

function checkMarkdown(file, text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) {
    fail(file, "missing YAML front matter between --- lines at the top of the file");
    return;
  }
  const data = parseYaml(file, match[1]);
  if (data === undefined) return;
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail(file, "front matter must be a YAML mapping");
    return;
  }
  for (const key of ["name", "about"]) {
    if (!isNonEmptyString(data[key])) fail(file, `front matter is missing "${key}"`);
  }
  if (data.type === undefined) fail(file, `front matter is missing "type"`);
  else checkType(file, data.type);
}

let entries;
try {
  entries = readdirSync(dir).sort();
} catch (e) {
  console.error(`Cannot read ${dir}: ${e.message}`);
  process.exit(2);
}

let checked = 0;
for (const name of entries) {
  const file = join(dir, name);
  if (statSync(file).isDirectory()) continue; // GitHub only reads files at the top of ISSUE_TEMPLATE
  const text = readFileSync(file, "utf8");
  if (/^config\.ya?ml$/.test(name)) {
    const data = parseYaml(file, text);
    if (data !== undefined) checkConfig(file, data);
  } else if (/\.ya?ml$/.test(name)) {
    const data = parseYaml(file, text);
    if (data !== undefined) checkForm(file, data);
  } else if (/\.md$/i.test(name)) {
    checkMarkdown(file, text);
  } else {
    continue;
  }
  checked++;
}

if (checked === 0) fail(dir, "no issue forms or templates found");

if (errors.length > 0) {
  for (const e of errors) console.error(`::error::${e}`);
  console.error(`\n${errors.length} problem(s) in issue forms and templates.`);
  process.exit(1);
}
console.log(`OK: ${checked} issue form/template file(s) in ${relative(process.cwd(), dir) || dir} are valid.`);
