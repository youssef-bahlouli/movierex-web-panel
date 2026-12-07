# chat/ — Multi-AI Coordination & Reference Docs

This folder has two uses:

1. **Coordination** — `agents.md` tracks which AI session is working on what right now, so two sessions running on the same project don't collide or duplicate work.
2. **Shared reference material** — drop specs, prompts, design notes, or anything else an AI session should read but doesn't need to update. Name files by topic (e.g. `search.md`, `onboarding-spec.md`). These are **not** part of the `CONTEXT.md` read-order — link to them from `project.md` or `tasks.md` where relevant instead of expecting every session to read the whole folder.
