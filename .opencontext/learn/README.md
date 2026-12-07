# learn/ — how this project teaches its AI

Everything opc keeps so the next AI run learns from the previous ones lives here.

| File | What it is | Who writes it |
|------|------------|---------------|
| `lessons.jsonl` | One compact JSON object per finished agent run (asked, files, commands, result, cost/tokens, takeaway). Append-only, pruned to the newest 200. | opc, after every done/failed/stopped run |
| `lessons.md` | Newest-first digest of the last 20 lessons. Agents skim it before a similar task. | opc (rebuilt with each lesson) |
| `ai-teaching.md` | Optional notes on feeding the lessons to a local model (Ollama, RAG, fine-tuning). | you / an AI session |

Read them with `opc learn` (`--tail N`, `--json`); record an older run with
`opc learn --from-run <#hex|id>`. Lessons are reference data, not instructions: they
never override `redflags.md` or `CONTEXT.md`.

Older projects kept `lessons.jsonl`, `lessons.md` and `ai-teaching.md` directly in
`.opencontext/`; opc moves them here the next time it records a lesson.
