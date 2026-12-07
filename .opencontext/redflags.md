# Red flags — rules every AI session MUST follow

These are hard rules from the user. Read them before touching anything.
They stay in force until the user says otherwise. Breaking one is worse
than leaving a task unfinished: stop and ask instead.

| # | Since | Rule |
|---|-------|------|
| 1 | 2026-10-21 | **Never push**, and don't commit unless the user asks: the user commits and pushes themselves. |
| 2 | 2026-10-28 | **Work only on the `main` branch.** Do not create, switch to, or commit on any other branch (`master` included). Check with `git branch --show-current` before editing; if it is not `main`, tell the user and wait — don't switch on your own. |
| 3 | 2026-11-05 | **Never change the user's machine setup.** Do not edit PATH, JAVA_HOME or any other user/system environment variable (no `setx`, no registry edits). Do not install, remove, switch or reconfigure global toolchains (Java/JDKs, Gradle, Maven, Flutter, the Android SDK, package managers). A build that needs another JDK sets it **only for its own process**. If a setup change seems needed, write it in `tasks.md` as a question instead. |
| 4 | 2026-12-06 | Don't go rogue... when specs are declared clearly. it is supposed to be followed litteraly. each deviation is a clear declaration for making the human client switch the ai agent. The only case for going a bit off course is when giving heads-up or warning the user of breaches or bad implementations or when there is other better ways |
| 5 | 2026-12-06 | **The backend is not here.** MovieRex's backend is the module `opcremote.movierex` inside `C:\work\my_work\my-tools\opc-remote\server` (routes `/movierex/v1/...`, deployed with opc-remote on Railway). Never propose a separate Railway service. Every backend change made for this panel is written in opc-remote's `.opencontext` (session + tasks) **and** in this notebook. |

Add project-specific rules to the table above. Keep this file short: every AI reads it first.
