/** Official documentation each lesson's facts were checked against (shown under "Checked against"). */
export interface Source { label: string; url: string }

export const SOURCES: Record<string, Source[]> = {
  'backups': [
    { label: "PostgreSQL docs: Continuous archiving and point-in-time recovery", url: 'https://www.postgresql.org/docs/current/continuous-archiving.html' },
    { label: "PostgreSQL docs: Backup and restore", url: 'https://www.postgresql.org/docs/current/backup.html' },
    { label: "Google SRE Book: Data integrity", url: 'https://sre.google/sre-book/data-integrity/' },
  ],
  'btree': [
    { label: "PostgreSQL docs: B-Tree indexes", url: 'https://www.postgresql.org/docs/current/btree.html' },
    { label: "PostgreSQL docs: Index types", url: 'https://www.postgresql.org/docs/current/indexes-types.html' },
  ],
  'concurrency': [
    { label: "PostgreSQL docs: Explicit locking", url: 'https://www.postgresql.org/docs/current/explicit-locking.html' },
    { label: "PostgreSQL docs: Transaction isolation", url: 'https://www.postgresql.org/docs/current/transaction-iso.html' },
  ],
  'consistency': [
    { label: "Brewer: CAP twelve years later", url: 'https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/' },
    { label: "Amazon Dynamo paper (SOSP 2007)", url: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf' },
  ],
  'index-scan': [
    { label: "PostgreSQL docs: Using EXPLAIN", url: 'https://www.postgresql.org/docs/current/using-explain.html' },
    { label: "PostgreSQL docs: Indexes", url: 'https://www.postgresql.org/docs/current/indexes-intro.html' },
    { label: "PostgreSQL docs: Index types", url: 'https://www.postgresql.org/docs/current/indexes-types.html' },
  ],
  'model': [
    { label: "MongoDB docs: Data modeling", url: 'https://www.mongodb.com/docs/manual/data-modeling/' },
    { label: "Microsoft Learn: Database normalization basics", url: 'https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description' },
  ],
  'normalization': [
    { label: "Microsoft Learn: Database normalization basics", url: 'https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description' },
    { label: "PostgreSQL docs: Constraints", url: 'https://www.postgresql.org/docs/current/ddl-constraints.html' },
  ],
  'pooling': [
    { label: "HikariCP: About pool sizing", url: 'https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing' },
    { label: "PgBouncer", url: 'https://www.pgbouncer.org/' },
    { label: "PostgreSQL docs: Connection settings", url: 'https://www.postgresql.org/docs/current/runtime-config-connection.html' },
  ],
  'row-column': [
    { label: "C-Store: A Column-oriented DBMS (paper)", url: 'https://people.csail.mit.edu/tdanford/6830papers/stonebraker-cstore.pdf' },
    { label: "Apache Parquet documentation", url: 'https://parquet.apache.org/docs/' },
  ],
  'schema': [
    { label: "PostgreSQL docs: Using EXPLAIN", url: 'https://www.postgresql.org/docs/current/using-explain.html' },
    { label: "C-Store: A Column-oriented DBMS (paper)", url: 'https://people.csail.mit.edu/tdanford/6830papers/stonebraker-cstore.pdf' },
  ],
  'transfer': [
    { label: "PostgreSQL docs: Transactions tutorial", url: 'https://www.postgresql.org/docs/current/tutorial-transactions.html' },
  ],
  'wal': [
    { label: "PostgreSQL docs: Write-ahead logging", url: 'https://www.postgresql.org/docs/current/wal-intro.html' },
    { label: "PostgreSQL docs: Reliability", url: 'https://www.postgresql.org/docs/current/wal-reliability.html' },
  ],
  'isolation': [
    { label: "PostgreSQL docs: Transaction isolation", url: 'https://www.postgresql.org/docs/current/transaction-iso.html' },
    { label: "PostgreSQL docs: Introduction to MVCC", url: 'https://www.postgresql.org/docs/current/mvcc-intro.html' },
  ],
  'deadlock': [
    { label: "PostgreSQL docs: Explicit locking (deadlocks)", url: 'https://www.postgresql.org/docs/current/explicit-locking.html' },
    { label: "PostgreSQL docs: Lock management settings", url: 'https://www.postgresql.org/docs/current/runtime-config-locks.html' },
  ],
  'n-plus-one': [
    { label: "PostgreSQL docs: Queries (table expressions, joins)", url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html' },
    { label: "PostgreSQL docs: Using EXPLAIN", url: 'https://www.postgresql.org/docs/current/using-explain.html' },
  ],
  'sql-injection': [
    { label: "OWASP: SQL Injection Prevention Cheat Sheet", url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
    { label: "PostgreSQL docs: PREPARE", url: 'https://www.postgresql.org/docs/current/sql-prepare.html' },
  ],
}
