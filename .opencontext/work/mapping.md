# Mapping

The history of the links between feats (`work/feats.md`) and tasks, bugs, tests, sessions
and business requirements. **Append-only:** never edit or delete a row. To remove a link,
add an `unlink` row (`opc link F-012 task 7 --unlink`); the current links are a replay of
every row. Every task state change adds a `state-change` row. Links the migration guessed
say `inferred` in Note until the user reviews them (`opc mapping --review`).

| Date | Feat ID | Kind | Item ID | Relation | Action | By | Note |
|---|---|---|---|---|---|---|---|
