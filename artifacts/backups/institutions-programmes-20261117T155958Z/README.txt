Read-only database snapshot. See manifest.json for scope, timestamp, row counts and SHA-256 hashes.
CSV values are unmodified database values, including UUID identifiers, foreign keys, JSON and dates.
PostgreSQL NULL is represented by the unquoted token \N. Empty strings remain distinct.
Restore with PostgreSQL COPY using matching schemas and NULL marker, respecting foreign keys.
Some import metadata references existing user IDs; user accounts are outside this backup.
This is a directory/programme data backup, not a full database/schema or server-crawl backup.
