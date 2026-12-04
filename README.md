# Databases, interactive

Sixteen short, visual lessons on how databases work, in English and Arabic. See how indexes and
B-trees find a row, how transactions and logs survive crashes, how data models and storage
layouts trade off, and change a setting (index, locking, replication choice, backups...) to watch it.

Live: https://databases.visualizedalgorithms.org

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
