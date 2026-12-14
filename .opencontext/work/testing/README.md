# testing/ — manual test checklists

One Markdown file per thing to test (an app version, a feature, a release), for example
`v1.7.md`. The AI writes the checklist; the person testing records results in **`opc ui` → project →
Tests** (or reads a summary with `opc tests`).

```markdown
# Flouss++ v1.7 — device test

## Planned tab
- [ ] Finance → **Planned** shows To Buy, bills and reserved money together
- [ ] Long-press a bill, then a reservation → "2 selected"; Delete removes both
```

- Headings (`##`, `###`) group the checks; every `- [ ] …` line is one check.
- Write each check as **action → expected result**, so it can be marked pass or fail.
- Results are saved by the UI in `testing/results/<checklist>.json` (status pass / fail / skip,
  a note, a timestamp, plus the app version, device and tester). The Markdown is never rewritten.
- Results are keyed by heading + item text: rewording a check makes it untested again.
- AIs: read the results (`opc tests`, or the JSON) at the start of a session. Every **fail** with
  its note is a bug to look at.
