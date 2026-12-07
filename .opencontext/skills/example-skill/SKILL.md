---
# A skill = one folder in .opencontext/skills/ with this SKILL.md file in it.
# To write your own: copy this folder, rename it (lowercase-with-dashes), change `name`
# and `description`, and delete the `example: true` line.
name: example-skill
# One line: WHAT it does and WHEN to use it. Every run prompt lists it, so keep it short.
# Longer text is allowed with `description: >` and indented lines below it.
description: EXAMPLE ONLY, not a real skill. Shows the SKILL.md format; never follow it for a task.
# `example: true` keeps this skill out of every run prompt (Settings → Skills shows it as skipped).
example: true
---

# Example skill

Below the frontmatter: the steps the agent follows once it decides this skill fits.
An agent reads this part only when it opens the file, so it may be as long as needed.

## When to use
- One or two lines on the situation this skill is for.

## Steps
1. A concrete step, with the exact command or file (`opc ...`, `npm run build`, `docs/x.md`).
2. The check that proves it worked.

## Notes
- Traps an earlier run hit, and how to avoid them.
- Extra files (scripts, templates) can sit next to this SKILL.md; name them here.
