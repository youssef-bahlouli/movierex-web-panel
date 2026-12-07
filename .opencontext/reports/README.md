# reports/

Reports written for the user: audits, reviews, investigations, benchmarks, run or
release summaries — anything longer than a `sessions.md` entry that is worth keeping
as a document of its own.

- **One Markdown file per report**, named `YYYY-MM-DD-short-slug.md` (the date first,
  so the newest sort last and listing never has to open every file).
- The **first line is `# Title`**. Optional metadata lines right under it:
  `Kind: audit` (free word: audit, review, benchmark, investigation, summary, …) and
  `Status: draft|final`.
- Start a report with `opc reports --new "Title" [--kind audit]`; list them with
  `opc reports` (newest first, `--limit N`, `--kind K`, `--json`) and print one with
  `opc reports --show <name>`.
- Link the report from the task or session it belongs to (e.g. `see reports/2026-11-21-ui-audit.md`).
- Reports are documents, not state: opc never rewrites them; `opc upgrade` only adds
  this README when it is missing.
