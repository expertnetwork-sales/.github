# Moraph — Expert Network Sales

Moraph builds and runs secure, audit-ready technology for financial services, healthcare and government. This organisation holds the tooling that writes the replies Moraph's experts send back to expert networks.

- Website: [www.moraph.com](https://www.moraph.com)
- Sister organisation: [expertnetwork-operations](https://github.com/expertnetwork-operations) (invite triage and the pre-chew, booked-call prep, and the Expert Assist app)

## What we build

| Product | What it does | Repository |
| --- | --- | --- |
| Expert network sales (`answer`) | A Cloudflare Worker that writes the final text of expert-network replies (email bodies, or one answer per question for web-form networks) from the expertnetworks pre-chew, in the expert's own voice, with an independent reviewer and learning from the owner's edits. API and MCP only, at `answer.moraph.workers.dev`; Claude spend is paused | [expertnetwork-sales/expertnetwork-sales](https://github.com/expertnetwork-sales/expertnetwork-sales) (private) |
| Community health files | Default issue forms and pull request template for every repository in this organisation | [expertnetwork-sales/.github](https://github.com/expertnetwork-sales/.github) |

## How we work

- **Issue forms.** New issues start from the org-wide templates: Bug, Feature, Work item, Decision needed, Epic and Initiative. Feature requests arrive labelled `needs-triage` until reviewed; other issues arrive unlabelled.
- **Hierarchy.** Work is tracked as Initiative > Epic > Feature / Task / Bug, using GitHub issue types and sub-issues. Blocking relationships are recorded as issue dependencies.
- **Project boards.** Work is tracked on the members-only **Moraph · Expert Networks** board, with Status (Backlog, Ready, In progress, In review, Done), Priority (P0–P3), Size (XS–XL) and two-week iterations.
- **Pull requests.** Every PR uses the template, links its issue with `Closes #<n>`, and states its test plan.

## Contact

Get in touch through [www.moraph.com/contact](https://www.moraph.com/contact). Please report security vulnerabilities privately to security@moraph.com (Moraph's published contact in [www.moraph.com/.well-known/security.txt](https://www.moraph.com/.well-known/security.txt)), not in a public issue; see our [security policy](https://github.com/expertnetwork-sales/.github/blob/main/SECURITY.md).
