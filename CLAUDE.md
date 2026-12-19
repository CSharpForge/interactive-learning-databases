# databases — Databases, interactive

Follows the standard in `../CLAUDE.md` (same approach as the Dilum Sanjaya style:
one topic, short visual lessons, original content). Only app-specific notes live here.

- Topic: databases. Live at https://databases.visualizedalgorithms.org. Route topic id: `databases`.
- Accent color: pink (`--accent` in `src/styles/tokens.css`, light + dark values).
- Languages: English (source) and Arabic (RTL). The Arabic should be reviewed by a native speaker.
- 16 lessons in 5 chapters (see `src/lessons/index.ts`):
  1. Finding data: index vs scan (rows select + index toggle), the B-tree (rows select, stack scene), normalization (toggle).
  2. Transactions: all-or-nothing transfer (toggle), two people one seat (locking select), the write-ahead log (toggle).
  3. Choosing a database: tables vs documents (select), consistency vs availability (select), row vs column store (select).
  4. Running a database: connection pooling (slider + toggle), backups and point-in-time recovery (select), design a schema (sandbox: 2 toggles + select, all three goals need all three right choices).
- Big numbers use the `num` unit (thousands separators with Western digits in every language).
- Scenes used: `FleetScene` (pages, nodes, connections, with cubes for rows), `StackScene` (B-tree levels), `SequenceScene` (transactions, models), `RouteScene` (write-ahead log, backups).
- Adding a lesson: write its story in `src/lessons/<chapter>.ts`, register it in `src/lessons/index.ts`,
  add `lessons/text/<id>.en.json` and `.ar.json`. `npm test` tells you exactly which keys are missing.
- Lint is ESLint on purpose: `oxlint` crashes on CPUs without AVX2. TypeScript is pinned to 6.0.x
  because typescript-eslint does not support 7 yet.
- Deploy: `./deploy.sh` (CI builds the image, the shared script in CSharpForge/app-deploy runs container `ila-databases` on 192.168.0.200 behind NPM; `--rollback`, `--status`). Runbook: `../CLAUDE.md`.

## Books
Lessons are based on: Designing Data-Intensive Applications (Kleppmann), Database Internals (Petrov), and for the SQL
injection lesson SQL Antipatterns, Volume 1 (Karwin, 2022, chapter 21 "SQL Injection"; added 2026-12-15 with the user's OK). See `src/lessons/sources.ts` and the parent CLAUDE.md, "Books first".
