# Installing opc (opencontext)

This folder (`.opencontext/`) is read and written by **opc**, the opencontext command
line tool and dashboard. You need it installed once per machine — not per project.
This file comes from the opencontext template; `opc upgrade` keeps it current.

## Requirements

- **Python 3.8+** on PATH (`python --version`).
- **git** (to install from GitHub, and for the Git / push features of opc ui).
- Optional: an AI agent CLI for agent runs — **Claude Code** (`claude`), **OpenCode**
  (`opencode`) or **Freebuff**. opc ui shows which ones it finds.
- Optional: `pywebview` for the native opc ui window (`pip install "opencontext[native]"`).

## Install

```bash
# from GitHub
pip install git+https://github.com/youssef-bahlouli/opc.git

# or from a local clone (editable: a `git pull` updates opc)
git clone https://github.com/youssef-bahlouli/opc.git
cd opc
pip install -e .
```

Both give you two commands: `opc` and `opencontext` (same tool). Without installing,
`python -m opencontext` from the clone works too.

Check it: `opc --help`, then `opc check` inside a project.

## Update

```bash
pip install --upgrade git+https://github.com/youssef-bahlouli/opc.git   # GitHub install
git pull                                                                # editable clone
```

Then bring each project's `.opencontext/` up to the new template:

```bash
opc upgrade            # this project: add missing files, merge CONTEXT.md / README.md
opc upgrade --all      # every project registered in opc ui
opc upgrade --dry-run  # show what would change first
```

The upgrade never rewrites project-owned files (tasks, bugs, sessions, project.md…);
CONTEXT.md / README.md are merged so lines a project added are kept.

## First steps

```bash
opc init               # create .opencontext/ in the current project
opc ui                 # the dashboard (all projects, tasks, agent runs, usage)
opc work               # what is open here: tasks, bugs, red flags, agent queue
```

## Uninstall

```bash
pip uninstall opencontext
```

The `.opencontext/` folders stay in your projects (they are plain Markdown/JSON).
opc ui's own settings live in `%APPDATA%\opencontext` (Windows) or
`~/.config/opencontext` (Linux/macOS).
