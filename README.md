# Moraph — Expert Network Sales — organization profile and GitHub defaults

Organization profile for Moraph — Expert Network Sales, with default issue templates and pull request template for every [expertnetwork-sales](https://github.com/expertnetwork-sales) repository without its own.

## Overview

The special `.github` repository of the [expertnetwork-sales](https://github.com/expertnetwork-sales) organization. GitHub reads it in two ways:

- `profile/README.md` is shown on the organization's page at https://github.com/expertnetwork-sales. Edit it to change that page.
- Files under `.github/` and `SECURITY.md` are the **defaults** for every repository in the organization that has no files of its own: issue templates, the pull request template and the security policy.

## Features

- Organization profile (`profile/README.md`).
- Default issue templates, each setting an organization issue type (Initiative > Epic > Feature / Task / Bug):
  - **Bug** (type Bug), **Work item** and **Decision needed** (type Task): Markdown templates.
  - **Feature request** (type Feature), **Epic** and **Initiative**: issue forms (YAML).
- Issue chooser links (`config.yml`): Moraph website (https://www.moraph.com); Report a security vulnerability (https://trust.moraph.com/vulnerability-reporting, which says to email security@moraph.com). Blank issues are allowed.
- Default pull request template (`.github/pull_request_template.md`).
- Organization security policy (`SECURITY.md`), the default for every repository without its own.

### Where each file is edited

Four files are **managed from [moraph-com/factory](https://github.com/moraph-com/factory)** (private) and copied here by its `scripts/org-templates.mjs`. Each sync overwrites them, so an edit made here is lost. Change them in factory's `.github/` folder instead:

| File here | Edit it in moraph-com/factory |
| --- | --- |
| `.github/ISSUE_TEMPLATE/bug.md` | `.github/ISSUE_TEMPLATE/bug.md` |
| `.github/ISSUE_TEMPLATE/work-item.md` | `.github/ISSUE_TEMPLATE/work-item.md` |
| `.github/ISSUE_TEMPLATE/decision-needed.md` | `.github/ISSUE_TEMPLATE/decision-needed.md` |
| `.github/pull_request_template.md` | `.github/pull_request_template.md` |

These are this repository's own and are edited here: `feature.yml`, `epic.yml`, `initiative.yml`, `config.yml`, `SECURITY.md`, `profile/README.md`, the CI workflow (`.github/workflows/ci.yml`) and the check script (`scripts/check-issue-templates.mjs`). So is this README, except its "Current work" section, which Moraph Factory refreshes.

## Tech stack

Markdown, Markdown issue templates and GitHub issue-form YAML. No build or runtime; a small Node script checks the templates in CI.

## Repository structure

```
.github/workflows/ci.yml                    CI: checks the templates and the commit messages
scripts/check-issue-templates.mjs           the issue form and template check
profile/README.md                           the organization profile shown on github.com/expertnetwork-sales
.github/ISSUE_TEMPLATE/bug.md               Bug template (type Bug); managed from moraph-com/factory
.github/ISSUE_TEMPLATE/config.yml           issue chooser: blank issues allowed; contact links
.github/ISSUE_TEMPLATE/decision-needed.md   Decision needed template (type Task); managed from moraph-com/factory
.github/ISSUE_TEMPLATE/epic.yml             Epic form (type Epic)
.github/ISSUE_TEMPLATE/feature.yml          Feature request form (type Feature)
.github/ISSUE_TEMPLATE/initiative.yml       Initiative form (type Initiative)
.github/ISSUE_TEMPLATE/work-item.md         Work item template (type Task); managed from moraph-com/factory
.github/pull_request_template.md            default pull request template; managed from moraph-com/factory
README.md                                   this file
SECURITY.md                                 organization security policy (the default for every repository)
```

## Getting started

Prerequisites: write access to `expertnetwork-sales/.github` and the GitHub CLI (`gh`) or a browser.

```sh
gh repo clone expertnetwork-sales/.github
cd .github
# edit profile/README.md, SECURITY.md or a file under .github/, then open a pull request
```

Do not edit `bug.md`, `work-item.md`, `decision-needed.md` or `pull_request_template.md` here: they are managed from moraph-com/factory and the next sync overwrites them (see [Where each file is edited](#where-each-file-is-edited)).

There is nothing to build; Node is needed only to run the check below. No environment variables or secrets.

## Checks

GitHub silently drops a broken issue form from the "New issue" chooser. CI (`.github/workflows/ci.yml`) runs
`node scripts/check-issue-templates.mjs` on every pull request: it fails, naming the file, when a form or template in
`.github/ISSUE_TEMPLATE` has invalid YAML, a missing field, a duplicate field id, or a `type:` that is not one of the
org's issue types (Task, Bug, Feature, Initiative, Epic). Run it locally with `npm ci && npm run check`.

## Deployment

Changes take effect as soon as they reach `main`: the profile on https://github.com/expertnetwork-sales updates at once, and the default templates apply to every repository without its own. This repository must stay **public** for GitHub to use it and show the profile. A repository with its own `.github/ISSUE_TEMPLATE/` folder or pull request template uses those instead.

## Related repositories

- [All expertnetwork-sales repositories](https://github.com/orgs/expertnetwork-sales/repositories) (the profile describes them).
- `expertnetwork-sales/.github-private` (private): the members-only organization profile.

## Security

Please do not report a vulnerability in a public issue. Report it privately:

- Email **security@moraph.com**, the contact published in [www.moraph.com/.well-known/security.txt](https://www.moraph.com/.well-known/security.txt).
- Moraph's disclosure policy: [trust.moraph.com/vulnerability-reporting](https://trust.moraph.com/vulnerability-reporting).

The full policy is [SECURITY.md](SECURITY.md).

## License / ownership

Proprietary — © Moraph. All rights reserved.

<!-- factory:current-work -->

## Current work

What Moraph Factory's agents are working on in this repository, refreshed automatically (2026-12-25). Each issue holds the detail.

**In progress**

- [Say in the README which templates are managed from moraph-com/factory](https://github.com/expertnetwork-sales/.github/issues/13) (in progress)
- [Add a check that fails when an issue form or template is broken](https://github.com/expertnetwork-sales/.github/issues/14) (in progress)
- [Make SECURITY.md's supported versions match what this organisation ships](https://github.com/expertnetwork-sales/.github/issues/11) (in progress)

<!-- /factory:current-work -->
