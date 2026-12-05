# supabase/ — the shared database

Think of this folder as the **rule book and filing cabinet plan** for the shared database.

- `migrations/` — the SQL that builds the database, in order (01 → 05). These are already applied to the
  live project **EAFUS Audit System** (`fbacliiytwuaohaxpoyq`, London). A new change = a new numbered file;
  never edit a file that has already been applied.
- `tests/` — 64 security checks (`runtests.py`) that log in as each role and try things they should and
  should not be able to do. They run against a **local** Postgres only (`reset_db.sh` wipes it first).

Secrets: the app uses only the *publishable* key (in `src/data/supabase-client.js`). The secret
service-role key must never be put in this project.
