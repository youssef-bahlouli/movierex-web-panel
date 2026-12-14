# archives/ — Archived History

Finished history moved out of the files agents read on entry. Files are appended, never rewritten.

**Markdown, one file per month** (`opc archive`):

- `tasks-YYYY-MM.md` — done tasks: DONE rows of every task table and finished `###` blocks (`opc archive -t`); `tasks-undated.md` holds the ones with no date
- `bugs-YYYY-MM.md` — fixed bugs (`opc archive -g`)
- `activity-YYYY-MM.jsonl` — old activity log lines (`opc archive -g`)
- `sessions-YYYY-MM.md` — old sessions from `sessions.md` (`opc archive -s` or `opc sessions --archive`)

**JSON lines, one record per item** (`opc condense`):

- `sessions.jsonl` — old sessions (`kind: "session"`)
- `bugs.jsonl` — fixed bugs (`kind: "bug"`, `bug` = the bug's number in bugs.md)
- `tasks.jsonl` — original wording of shortened open tasks, when an agent wrote one
- `originals.jsonl` — the pre-condense text of the start files, one record per section (`n: "project.md#3"`); text already archived in another file is replaced by a `⟦archived <file> <sha>⟧` placeholder, so nothing is stored twice

Every record: `{"kind", "n", "date", "title", "archived", "body"}` (+ `bug`, `run`). A record is at most 2,000 characters; a longer item is split into records with the same `kind`/`n` and a `part` field (`"2/3"`). `n` is unique per file, so a pointer such as ``grep -F '"n": 12,' .opencontext/archives/sessions.jsonl`` returns exactly one item (all its parts).

**Rules**

- Never read on entry and not part of the `CONTEXT.md` read-order. Never read an archive file whole: grep one item (`opc archive --find <words>`, one hit per item, or the pointer's `grep -F`).
- The done-before gate still reads the task archives, so archived work counts as done.
- `tasks.md` / `bugs.md` keep `<!-- opc:archive last-task=N -->` / `last-bug=N` markers: the highest number ever used, never lowered, so a number is never reused.

Older projects kept these in `archive/` and `sessions/archive-*.md`; opc still reads those, and `opc archive --migrate` (or `opc condense`) moves them here.
