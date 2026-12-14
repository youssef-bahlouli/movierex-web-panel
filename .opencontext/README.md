# .opencontext/ — AI Session Handoff System

**Purpose:** Give every AI that enters this project the full context of what happened before, so work continues seamlessly across sessions.

## For Humans

To start a new session, tell the AI:

> Read .opencontext/CONTEXT.md then the other .opencontext/ files in order, then continue based on work/tasks.md and work/bugs.md.

The AI will read its memory, understand the project state, and pick up where the last session left off.

## For AIs

This folder is your memory. Read `CONTEXT.md` first — it contains the full protocol. The short version:

1. **Read** all files to understand state
2. **Update** as you work (tasks, bugs, decisions)
3. **Write** a session log entry before leaving

The next AI after you will thank you.

## Structure

`init` creates all of this:

```
.opencontext/
  redflags.md      ← hard rules from the user (branch, push, machine setup) — read first
  scripts.json     ← the project's scripts as buttons in opc ui → Scripts (name, desc, command, args); `opc scripts`
  CONTEXT.md       ← protocol: how AI should read & update these files
  README.md        ← this file
  project.md       ← architecture, setup/run commands, key decisions
  tech-stack.md    ← runtimes, frameworks, services and tooling, with versions
  business-reqs.md ← the user's business requirements (BR-01, …); agents link to them, never rewrite them
  activity.jsonl   ← activity log, one JSON line per thing done (`opc log`); pruned to the newest 500
  config.json      ← task / bug / feat / requirement numbering (a number is never reused) and condense settings
  INSTALL.md       ← how to install / update / remove opc itself
  install-and-usage.md ← this project's own user guide (install, use, update)

  work/            ← the working files (opc 1.0)
    feats.md       ←   every feature (F-012), by section / sub-section, with status, reqs, actors
    mapping.md     ←   append-only history of feat links to tasks, bugs, tests, sessions, reqs
    tasks.md       ←   tasks: PLAN → IMPL → TEST → REVIEW → DONE, plus BLOCKED
    user-input-tasks.md ← tasks written by the user in opc ui → Tasks (merge into tasks.md)
    bugs.md        ←   known bugs with locations and status
    sessions.md    ←   session log, most recent sessions first-read
    testing/       ←   manual test checklists (`- [ ] action → expected`), one .md per part
      README.md    ←     the convention; each checklist holds its own results block
    archives/      ←   archived tasks, bugs, sessions and activity (`opc archive`, `opc condense`)
      README.md    ←     monthly files + *.jsonl records; never read on entry — `opc archive --find`
  attachments/     ← files/images the user attached to an agent task (own folder per task)
  reports/         ← reports for the user, one dated .md each (`opc reports`)
    README.md      ←   the naming convention (YYYY-MM-DD-slug.md, `# Title`, Kind:/Status:)
  skills/          ← this project's skills: <name>/SKILL.md, listed in every run prompt
    example-skill/ ←   how to write one (`example: true`: never listed in a run prompt)
  learn/           ← the learn plan: lessons from every finished agent run (`opc learn`)
    README.md      ←   lessons.jsonl (JSON per run), lessons.md (digest), ai-teaching.md

  backups/         ← copies made before `opc upgrade` / `opc condense` changed something
  non-template/    ← the user's own notes and drafts — opc and agents leave them alone

  chat/            ← multi-agent coordination + shared reference docs
    README.md      ←   explains the two uses below
    agents.md      ←   who is working on what right now, so sessions don't collide
    <topic>.md     ←   specs/prompts/notes any AI session can read but doesn't own

  diagrams/        ← PNG architecture/schema diagrams + their .mmd sources
    README.md      ←   the convention, and how to actually render one
```

`work/archives/`, `chat/README.md`/`agents.md`, and `diagrams/` are starter scaffolding — leave them empty/unused if you don't need archiving, multi-agent coordination, or diagrams yet, they cost nothing sitting there.
