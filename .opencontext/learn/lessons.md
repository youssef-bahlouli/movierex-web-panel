# Lessons — how work got done in this project

Auto-maintained by opc after every finished agent run (newest first, the last 20 runs). The full machine-readable log is `learn/lessons.jsonl` (`opc learn --json`). Skim these before a similar task; they record what was asked, what the agent actually touched, and the result.
## #12-01 · the debrid is not a good idea, figure out a way, for the web panel to… · done · 2026-12-12 11:46 · 0.8 min
- **Asked:** the debrid is not a good idea, figure out a way, for the web panel to have movies watched and anime and all the mobile movierex can do
- **Did:** 0 file(s) · 6 command(s) · 6 tool call(s)
- **Commands:** `cd /c/work/my_work/movierex-web-panel; ls; ls site/browse; wc -l site/browse/*.js; cat .opencontext/CONTEXT.md | head -…`; `cd /c/work/my_work/movierex-web-panel/.opencontext; cat redflags.md; cat tasks.md | head -60; cat user-input-tasks.md;…`; `cd /c/work/my_work; ls android_work; find . -maxdepth 4 -iname "*movierex*" -not -path "*/node_modules/*" 2>/dev/null |…`; `cd /c/work/my_work/android_work/first_app/movierex; ls; cat pubspec.yaml 2>/dev/null | sed -n '/dependencies/,/dev_depe…` (+2 more)
- **Result:** I checked how the mobile app plays video. It doesn't use a server or debrid. Each phone runs its own torrent engine (`mobile/lib/torrent/torrent_engine.dart`, native libtorrent). It finds sources through Torrentio, YTS, apibay and Knaben, downloads the pieces itself and plays them with libmpv, which handles MKV, HEVC and AC3. A browser can't do that. A web page can't connect to ordinary torrent peers; WebTorrent can only reach the few peers that support WebRTC. It also can't play most MKV, HEVC…
- **Takeaway:** Done — 6 command(s). I checked how the mobile app plays video. It doesn't use a server or debrid. Each phone runs its own torrent engine (`mobile/lib/torrent/torrent_engine.dart`, native libtorrent). I…

