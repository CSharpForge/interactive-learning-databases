# Databases, interactive

Sixteen short, visual lessons on how databases work, in English and Arabic. See how indexes and
B-trees find a row, how transactions and logs survive crashes, how data models and storage
layouts trade off, and change a setting (index, locking, replication choice, backups...) to watch it.

**[Try it live →](https://databases.visualizedalgorithms.org)**

![First lesson of Databases, interactive: an interactive diagram next to step-by-step notes](docs/screenshot-lesson.png)

## What you'll learn

**1. Finding data**

1. Why indexes make queries fast
2. Inside an index: the B-tree
3. Normalization: store each fact once

**2. Transactions**

4. Transactions: all or nothing
5. Two people, one seat
6. Surviving a crash: the write-ahead log

**3. Choosing a database**

7. Tables or documents?
8. Consistency or availability?
9. Row store vs column store

**4. Running a database**

10. Connection pooling
11. Backups and point-in-time recovery
12. Design a schema

**5. Going further**

13. What can a transaction see?
14. Deadlocks
15. The N+1 query problem
16. SQL injection

![Course overview with all 16 lessons](docs/screenshot-overview.png)

## Stack

React, TypeScript and Vite. Hash routing, so the static build works on any host.
Tests with Vitest, linting with ESLint, translations with i18next.
Lessons are data: a story generator plus a text file per language (`src/lessons`).

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck && npm run lint && npm test
npm run build      # static site in dist/
```

## Docker

```bash
docker build -t interactive-learning-databases .
docker run --rm -p 8080:80 interactive-learning-databases
```

## Notes

The teaching approach (one topic per app, short step-by-step lessons with a visual that
responds to you) is inspired by the interactive learning apps of
[Dilum Sanjaya](https://dilum.dev). All lessons, diagrams and styling here are original.

## License

[MIT](LICENSE). Free and open source.
