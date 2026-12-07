# diagrams/ — Architecture & Schema Diagrams

Starter scaffolding — empty until the project needs it, costs nothing sitting here (same idea as `archives/` and `chat/`). Use this folder for PNG diagrams that are worth keeping alongside the project's memory: architecture/service boundaries, data schemas, state machines, anything a picture explains faster than `project.md` prose.

## Convention

For each diagram, keep both the rendered PNG and its editable source side by side:

```
diagrams/
  <name>.png            ← rendered, what gets looked at
  src/<name>.mmd         ← Mermaid source, what gets edited
```

Small PNGs (tens to low hundreds of KB) are fine to commit — unlike model weights or other large binaries a project might gitignore, a diagram is genuine documentation. Edit the `.mmd` source and re-render, never hand-edit a PNG.

## How to actually render one (the skill)

Generate PNGs from Mermaid source via `mermaid-cli` through `npx` — no permanent install needed, and it reuses whatever Chrome/Chromium is already on the machine instead of downloading a fresh one:

```bash
export PUPPETEER_SKIP_DOWNLOAD=true
export PUPPETEER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"   # adjust to the real Chrome path
npx -y @mermaid-js/mermaid-cli -i src/my-diagram.mmd -o my-diagram.png -b white -w 1400
```

Adjust `PUPPETEER_EXECUTABLE_PATH` to wherever Chrome/Chromium actually lives on the machine (or drop both env vars if you don't mind Puppeteer downloading its own — usually ~200MB, worth avoiding on a disk-constrained machine). `-b white` sets a plain background; `-w` sets pixel width — widen it if a diagram's node labels get cramped.

**Known gotchas, worth knowing before debugging them from scratch:**
- Mermaid class-diagram notes (`note for X "..."`) need `<br/>` for line breaks — a literal `\n` in the string renders as the literal two characters `\n`, not a break.
- Literal parentheses `()` inside note text can render mangled (URL-encoded as `%28%29`) in some renderer versions — write around them (e.g. spell out "run" instead of "run()") rather than fighting it.
- If a render silently produces a tiny/blank PNG, check the `.mmd` syntax first (a stray unmatched bracket or quote is the usual cause) before suspecting the renderer or the Puppeteer/Chrome setup.

## When to bother

Not every project needs this folder used. Reach for it when:
- The architecture has a real shape worth drawing (multiple processes/services, a non-obvious data flow) — a text description in `project.md` doesn't replace a diagram once there's more than 2-3 boxes and arrows to track.
- A schema/contract is worth pinning down precisely (a request/response shape, a class hierarchy, a state machine) — the kind of thing that's easy to get subtly wrong describing in prose.
- Someone (human or AI) asks for one directly.

A project with a simple, obvious shape doesn't need diagrams just because the folder exists — leave it empty rather than manufacturing a diagram nobody needs.
