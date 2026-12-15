# Mapping

The history of the links between feats (`work/feats.md`) and tasks, bugs, tests, sessions
and business requirements. **Append-only:** never edit or delete a row. To remove a link,
add an `unlink` row (`opc link F-012 task 7 --unlink`); the current links are a replay of
every row. Every task state change adds a `state-change` row. Links the migration guessed
say `inferred` in Note until the user reviews them (`opc mapping --review`).

| Date | Feat ID | Kind | Item ID | Relation | Action | By | Note |
|---|---|---|---|---|---|---|---|
| 2026-12-15 02:34 | F-015 | task | 1 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-017 | task | 1 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-021 | task | 1 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-013 | task | 1 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | task | 2 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-003 | task | 3 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-005 | task | 3 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-008 | task | 3 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | task | 3 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-007 | task | 4 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-014 | task | 5 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-020 | task | 5 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-018 | task | 6 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | task | 6 | implements | link | claude | inferred |
| 2026-12-15 02:34 | F-018 | task | 7 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-014 | task | 7 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-018 | task | 8 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | task | 8 | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | task | 9 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | task | 10 | fixes | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | task | 10 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-003 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-004 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-005 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-006 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-007 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-008 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-009 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-010 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-011 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-012 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-013 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-015 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-017 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-018 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-020 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-021 | test | web-app.md | tests | link | claude | inferred |
| 2026-12-15 02:34 | F-003 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-004 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-005 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-006 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-007 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-008 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-009 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-010 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-011 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-012 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-013 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-014 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-015 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-017 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-020 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-021 | session | Session 1 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-004 | session | Session 2 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-007 | session | Session 2 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-003 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-005 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-008 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-012 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-018 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | session | Session 3 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-012 | session | Session 4 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-015 | session | Session 4 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-016 | session | Session 4 | touches | link | claude | inferred |
| 2026-12-15 02:34 | F-019 | session | Session 4 | touches | link | claude | inferred |
| 2026-12-15 02:38 | F-003 | task | 3 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-003 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-003 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-003 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-004 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-004 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-004 | session | Session 2 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-005 | task | 3 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-005 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-005 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-005 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-006 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-006 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-007 | task | 4 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-007 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-007 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-007 | session | Session 2 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-008 | task | 3 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-008 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-008 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-008 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-009 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-009 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-010 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-010 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-011 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-011 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-012 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-012 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-012 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-012 | session | Session 4 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-013 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-013 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-013 | task | 1 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-014 | task | 5 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-014 | task | 7 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-014 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:38 | F-015 | task | 1 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-015 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-015 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-015 | session | Session 4 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | task | 2 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | task | 3 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | task | 10 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-016 | session | Session 4 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-017 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-017 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-017 | task | 1 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-018 | task | 6 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-018 | task | 8 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-018 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-018 | task | 7 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-018 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | task | 6 | implements | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | task | 8 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | task | 9 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | session | Session 3 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | session | Session 4 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-019 | task | 10 | fixes | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-020 | session | Session 1 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-020 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-020 | task | 5 | touches | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-021 | task | 1 | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-021 | test | web-app.md | tests | link | user (opc ui) | reviewed |
| 2026-12-15 02:39 | F-021 | session | Session 1 | touches | link | user (opc ui) | reviewed |
