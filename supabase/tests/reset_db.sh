#!/usr/bin/env bash
# Rebuilds a LOCAL test database (Postgres on socket /tmp/pg, port 5499) from the migrations, then adds test users.
# Never point this at the live Supabase project: it drops everything first.
cd "$(dirname "$0")"
psql -h /tmp/pg -p 5499 -U postgres -q -c "drop schema public cascade; drop schema private cascade; drop schema auth cascade; drop role authenticated; drop role anon; create schema public; grant all on schema public to public;" 2>&1 | grep -v cascade
for f in 00_supabase_mock.sql ../migrations/01_schema.sql ../migrations/02_rls.sql ../migrations/03_rules.sql ../migrations/04_phase1.sql seed.sql; do
  psql -h /tmp/pg -p 5499 -U postgres -v ON_ERROR_STOP=1 -q -f "$f" 2>&1 | tail -2
done
