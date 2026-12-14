# Context Handoff Protocol

This folder is this project's AI memory system. Any AI entering this project MUST follow this protocol.

## On Entry — Read these files in order:

0. `redflags.md` — **Hard rules from the user** (branch, push, machine setup). Read first, always obey.
1. `project.md` — Understand architecture, entry points, key files, and how to install/run/test/build the project
2. `tech-stack.md` — The runtimes, frameworks, services and tooling the project needs, with versions
3. `business-reqs.md` — The user's business requirements (`BR-01`, …). Never rewrite them
4. `work/feats.md` — Every feature (`F-012`), grouped by section and sub-section
5. `work/tasks.md` — See open issues, fixed bugs, remaining work
6. `work/user-input-tasks.md` — Tasks the user wrote in opc ui → Tasks (migrate them into `work/tasks.md`: `opc user-tasks --migrate`)
7. `work/bugs.md` — See all known bugs and their status
8. `work/sessions.md` — See what was done and what decisions were made
9. `README.md` — Folder overview

Then proceed based on `work/tasks.md` and `work/bugs.md`. (`work/mapping.md`, the history of the
links between feats and work items, is not read on entry: `opc mapping F-012` shows one feat's links.)

**Task states:** `PLAN → IMPL → TEST → REVIEW → DONE`, plus `BLOCKED (from <state>): <reason>`
(from any state but DONE). Move a task with `opc advance-task N`, `opc block-task N --reason "…"`
and `opc unblock-task N`; every state change adds a row to `work/mapping.md`.

## Before Working — write the plan down

Before you change any file, record what you are about to do in this folder, so a
cut-off session can be picked up without guessing:

1. Write a short `## Session Plan — YYYY-MM-DD HH:MM` block at the top of
   `work/sessions.md` (or add new `PLAN` rows to `work/tasks.md` when the steps are real tasks).
2. List the steps you will take, the files you expect to touch and the checks you
   will run.
3. Update it as you go; mark steps done instead of leaving the plan stale.

`opc` puts this rule at the start of every agent prompt (`PREAMBLE_RULES` in
`opencontext/runs/prompts.py`), so background and terminal runs follow it too.

Use `opencontext context` (or `opc context`) to print all of the above in one go. Once a file gets large, prefer the targeted commands instead of a full read: `opc project`, `opc stack`, `opc tasks --status open`, `opc bugs --status unfixed`, `opc sessions --tail 5`.

## During Session — You MUST update as you work:

| When | What to update |
|------|---------------|
| Fix a bug | Move it from `work/bugs.md` (Unfixed) to `work/bugs.md` (Fixed). Add to `work/tasks.md` (Fixed Bugs) |
| Start, test, review or finish a task | `opc start-task N` / `opc advance-task N` (PLAN → IMPL → TEST → REVIEW → DONE); stuck: `opc block-task N --reason "…"`, later `opc unblock-task N`. DONE moves it to Completed Tasks: add details of what was implemented |
| Work on a feature | Find its feat in `work/feats.md` (`opc feats`) or add one: `opc add-feat "Title" --section "…" [--sub "…"]`. Link every task, bug, checklist and session to its feat: `--feat F-012` on `add-task` / `add-bug`, or `opc link F-012 task 7` (`bug`, `test`, `session`, `req`). Never edit `work/mapping.md` by hand: it is append-only (`opc link … --unlink` removes a link) |
| The user adds a business requirement | `opc add-req "Title" --text "…"` (or the user writes it in `business-reqs.md`); link feats to it with `opc link F-012 req BR-03`, never reword it |
| User wrote tasks in opc ui | Migrate `user-input-tasks.md` into `tasks.md` as formal rows, then remove them from `user-input-tasks.md`: `opc user-tasks --migrate` (a task already in `tasks.md` is only removed; `opc migrate-user-task N --task M` names its row) |
| Add, reorder or date a task from the terminal | `opc add-task --title "…" [--priority …] [--status open] [--date …]` and `opc reorder-task <#> --to <n>` edit the Open Tasks table only; `add-task` appends, `reorder-task` moves a task and compacts the list to 1..N, `Date` is optional |
| Make a decision | Log it in `work/sessions.md` (Decision Log) |
| Finish something notable (task done, tests run, build made, bug fixed) | One line in the activity log: `opc log -k task\|test\|build\|fix\|note -m "…"` (`activity.jsonl`; `done-task`, `add-bug` and agent runs log themselves). `opc log` shows the latest entries |
| Spot a new bug | Add it to `work/bugs.md` (Unfixed): `opc add-bug -t "…" [--feat F-012]` |
| Add, rename or change a project script (build, test, deploy, seed…) | Keep its entry in `scripts.json` up to date (`id`, `name`, `desc`, `run`, `args`; see `opc scripts` and the guide): it is the project's Run button in `opc ui` → Scripts. Run one with `opc script run <id> --arg key=value` |
| Something needs testing by a person (device, UI) | Write a checklist in `work/testing/<name>.md` (`- [ ] action → expected`); they record results in `opc ui` → Tests, which writes them into a results block at the end of the same file (never edit that block). Read failures with `opc tests` |
| Add, remove or upgrade a runtime, framework, service or core tool | Update its row and version in `tech-stack.md` |
| Change how users install, configure or use the project | Update `install-and-usage.md` (the user-facing guide) |
| Write a report (audit, review, investigation, benchmark, run summary) | One file per report in `reports/`: `opc reports --new "Title" [--kind audit]` creates `reports/YYYY-MM-DD-slug.md`; list with `opc reports`, link it from the task/session — see `reports/README.md` |
| Start a task, or repeat a procedure | `skills/` holds this project's skills (`<name>/SKILL.md`, listed in the run prompt): read the matching `SKILL.md` before working; when you find a repeated procedure worth saving, add a skill (copy `skills/example-skill/`) |
| Add a task or bug by hand | Take the next number after `last_task` / `last_bug` in `config.json` (or use `opc add-task` / `opc add-bug`, which do it): numbers are never reused, archived ones included |
| The start files get long (`opc check` / `opc tokens` say so) | Move finished history to `work/archives/`: `opc archive` (keeps recent work, archives DONE tasks only) or `opc condense` then `opc condense --apply` and `opc condense --check`; search it with `opc archive --find "words"`. `work/mapping.md` is never archived |
| Meet `non-template/` | The user's own notes and drafts: leave them alone unless the task asks for them |
| Architecture/schema is non-obvious or asked about | Consider a PNG in `diagrams/` — see `diagrams/README.md` for the render skill (Mermaid via `mermaid-cli`/`npx`). Don't manufacture one for a simple, obvious shape. |

## On Exit — Before the session ends, you MUST:

1. Write a new entry in `work/sessions.md` with what was done, headed `## Session N — YYYY-MM-DD HH:MM — title` (date **and** time)
2. Ensure `work/tasks.md` reflects all completed and remaining work, each task in its right state
3. Ensure `work/bugs.md` is accurate (fixed vs unfixed)
4. Update the feats: `work/feats.md` (new feats, `opc edit-feat F-012 --status done`) and their links in
   `work/mapping.md` (`opc link F-012 task|bug|test|session N`, including this session: `opc link F-012 session "Session N"`)
5. Update `project.md` if architecture or setup/run commands changed
6. Update `tech-stack.md` if a dependency or its version changed
7. Update `install-and-usage.md` if install steps, configuration or usage changed

## Treat This File Carefully

`CONTEXT.md` is the protocol every AI follows. Edit it with care: never delete or
rewrite its protocol lines, and never replace the whole file. Project-specific rules
belong in `redflags.md`; if a note must live here, add it as your own lines or your
own `##` section. `opc upgrade` merges the newer template into this file and keeps
every line the project added (an old copy goes to `backups/` if reworded protocol
text is dropped).

## Why This Exists

Different AI sessions don't share memory. This folder bridges that gap. If you're an AI reading this, you are the continuation of previous work. Your job is to read, understand, then act — and leave the next AI a clear picture.
