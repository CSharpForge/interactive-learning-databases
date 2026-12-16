/** What each lesson is based on: book chapters first, then at most one official page to check it online. */
export interface Source { label: string; url: string }
export interface Book { title: string; authors: string; edition?: string; year: number; url: string; chapters: Record<number, string> }
/** A chapter of a book; `url` points at that chapter when the book is free to read online. */
export interface Reading { book: keyof typeof BOOKS; chapter: number; url?: string }

/** Chapter titles are copied from each publisher's table of contents (checked 2026-12-15). */
export const BOOKS = {
  ddia: { title: "Designing Data-Intensive Applications", authors: "Martin Kleppmann", edition: "1st edition", year: 2017, url: "https://www.oreilly.com/library/view/designing-data-intensive-applications/9781491903063/",
    chapters: { 1: "Reliable, Scalable, and Maintainable Applications", 2: "Data Models and Query Languages", 3: "Storage and Retrieval", 4: "Encoding and Evolution", 5: "Replication", 6: "Partitioning", 7: "Transactions", 8: "The Trouble with Distributed Systems", 9: "Consistency and Consensus", 10: "Batch Processing", 11: "Stream Processing", 12: "The Future of Data Systems" } },
  dbi: { title: "Database Internals", authors: "Alex Petrov", year: 2019, url: "https://www.oreilly.com/library/view/database-internals/9781492040330/",
    chapters: { 1: "Introduction and Overview", 2: "B-Tree Basics", 3: "File Formats", 4: "Implementing B-Trees", 5: "Transaction Processing and Recovery", 6: "B-Tree Variants", 7: "Log-Structured Storage", 8: "Introduction and Overview", 9: "Failure Detection", 10: "Leader Election", 11: "Replication and Consistency", 12: "Anti-Entropy and Dissemination", 13: "Distributed Transactions", 14: "Consensus" } },
  // Added for the SQL injection lesson (agreed with the user 2026-12-15). The publisher's contents list has no chapter
  // numbers; its release notes say "Added Chapter 21, SQL Injection", so only that chapter is listed here.
  sqlap: { title: "SQL Antipatterns, Volume 1", authors: "Bill Karwin", year: 2022, url: "https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/",
    chapters: { 21: "SQL Injection" } },
} satisfies Record<string, Book>

export const READING: Record<string, Reading[]> = {
  'backups': [{ book: 'ddia', chapter: 5 }],
  'btree': [{ book: 'ddia', chapter: 3 }, { book: 'dbi', chapter: 2 }],
  'concurrency': [{ book: 'ddia', chapter: 7 }],
  'consistency': [{ book: 'ddia', chapter: 9 }, { book: 'ddia', chapter: 5 }],
  'deadlock': [{ book: 'dbi', chapter: 5 }, { book: 'ddia', chapter: 7 }],
  'index-scan': [{ book: 'ddia', chapter: 3 }, { book: 'dbi', chapter: 1 }],
  'isolation': [{ book: 'ddia', chapter: 7 }],
  'model': [{ book: 'ddia', chapter: 2 }],
  'n-plus-one': [{ book: 'ddia', chapter: 2 }],
  'normalization': [{ book: 'ddia', chapter: 2 }],
  'pooling': [{ book: 'dbi', chapter: 1 }],
  'row-column': [{ book: 'ddia', chapter: 3 }],
  'schema': [{ book: 'ddia', chapter: 12 }, { book: 'ddia', chapter: 3 }],
  'sql-injection': [{ book: 'sqlap', chapter: 21 }],
  'transfer': [{ book: 'ddia', chapter: 7 }, { book: 'dbi', chapter: 5 }],
  'wal': [{ book: 'ddia', chapter: 3 }, { book: 'dbi', chapter: 5 }],
}

/** Lessons no book on the list covers, and why; they rest on their official page instead. */
export const WITHOUT_BOOK: Record<string, string> = {}

/** One official page per lesson, so a reader without the book can still check the idea. */
export const SOURCES: Record<string, Source[]> = {
  'backups': [{ label: "PostgreSQL docs: Continuous archiving and point-in-time recovery", url: "https://www.postgresql.org/docs/current/continuous-archiving.html" }],
  'btree': [{ label: "PostgreSQL docs: B-Tree indexes", url: "https://www.postgresql.org/docs/current/btree.html" }],
  'concurrency': [{ label: "PostgreSQL docs: Transaction isolation", url: "https://www.postgresql.org/docs/current/transaction-iso.html" }],
  'consistency': [{ label: "Brewer: CAP twelve years later (InfoQ)", url: "https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/" }],
  'deadlock': [{ label: "PostgreSQL docs: Explicit locking (deadlocks)", url: "https://www.postgresql.org/docs/current/explicit-locking.html" }],
  'index-scan': [{ label: "PostgreSQL docs: Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" }],
  'isolation': [{ label: "PostgreSQL docs: Transaction isolation", url: "https://www.postgresql.org/docs/current/transaction-iso.html" }],
  'model': [{ label: "MongoDB docs: Data modeling", url: "https://www.mongodb.com/docs/manual/data-modeling/" }],
  'n-plus-one': [{ label: "PostgreSQL docs: Queries (joins)", url: "https://www.postgresql.org/docs/current/queries-table-expressions.html" }],
  'normalization': [{ label: "Microsoft Learn: Database normalization basics", url: "https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description" }],
  'pooling': [{ label: "HikariCP: About pool sizing", url: "https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing" }],
  'row-column': [{ label: "Apache Parquet documentation", url: "https://parquet.apache.org/docs/" }],
  'schema': [{ label: "PostgreSQL docs: Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" }],
  'sql-injection': [{ label: "OWASP: SQL Injection Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" }],
  'transfer': [{ label: "PostgreSQL docs: Transactions tutorial", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html" }],
  'wal': [{ label: "PostgreSQL docs: Write-ahead logging", url: "https://www.postgresql.org/docs/current/wal-intro.html" }],
}
