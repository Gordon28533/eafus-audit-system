# CLAUDE.md — rules for working on EAFUS

EAFUS (Enterprise Multi-Centre Audit Findings Unified System) tracks internal audit findings for the
Kumasi, Tema and Takoradi Takeover Centres and Head Office (Accra). It is plain HTML, CSS and JavaScript
with no framework. Data lives in a shared Supabase database (project `fbacliiytwuaohaxpoyq`, London); the
two outside libraries (supabase-js, DOMPurify) are copied into `src/vendor/` so the build needs no installs. `npm run build` joins everything into one standalone file:
`dist/EAFUS.html`.

## Project rules (always follow)
1. Git must be set up. Make a save point (commit) before any cleanup or big change.
2. Clean up one folder at a time, and never change what the app does while cleaning up.
3. Keep code readable for a beginner. Plain words in comments.
4. Screens go in `src/pages`, shared pieces go in `src/components`, signing in/loading/saving goes in `src/data`.
   Outside libraries go in `src/vendor` (never edited by hand; skipped by the 300-line check).
5. One job per file.
6. No file over 300 lines. `npm run check` enforces this.
7. Before writing anything new, check whether it already exists (search `src/` first).
8. Keep these rules in this file.
9. When explaining folders, explain them simply, as if to a ten-year-old.

## How the code fits together
- `src/index.html` is the skeleton. `<!-- @include path -->` pulls in markup files; `<link>` and `<script src>`
  tags list the styles and scripts. The build inlines all of them.
- Scripts are classic scripts (not ES modules) that share one global scope, loaded in the order listed in
  `src/index.html`: data → components → pages → `main.js`. Buttons call functions by name in `onclick="..."`,
  so a function a button uses must stay a top-level function.
- Shared state lives in `src/data/state.js` (`findings`, `mapRecords`, `mlRecords`, `centreMetrics`, and the
  active filters). `src/data/remote-load.js` fills these from the database and keeps each row's database id
  in `_uuid` (and a finding's workflow stage in `_stage`). Fields starting with `_` are never shown or exported.
- To change data: write a function in `src/data/remote-save.js`, and call it through
  `saveThenRefresh(() => yourFunction(...))`. That shows "Saving...", reloads everything from the database
  and redraws the pages. Never change the lists directly and never save to localStorage.
- An update or delete that the database refuses returns zero rows instead of an error. Add `.select('id')`
  and wrap it in `mustTouch(...)` so the person sees "You do not have permission".
- Roles: `src/data/session.js` decides which tabs each role sees (`ROLE_TABS`, taken from the design doc).
  Buttons only audit staff use get class `edit-only`; Chief Auditor only: `chief-only`; note posting: `post-only`.
  This only tidies the screen. The real protection is row-level security in `supabase/migrations`.
- The version number comes only from `package.json`. Write `{{VERSION}}` in HTML, or use `SYSTEM_VERSION` in JS.

## Safety rules for code
- Text from users or saved data must go through `escapeHtml()` before it is put into HTML.
- Values inside `onclick="fn('...')"` must go through `jsStr()`.
- Dates are stored as `YYYY-MM-DD` and shown with `fmtDate()`.
- `condition` (the 5-C "Conditions" field) is the only field that is allowed to hold HTML (tables), and it
  always passes through `cleanHtml()` (DOMPurify) when it is loaded and before it is saved.

## Database rules (always follow)
- Only the **publishable** key may appear in `src/`. The secret service-role key never goes in this project.
- Never change a migration that is already applied. Add a new numbered file in `supabase/migrations/`,
  add tests for it in `supabase/tests/runtests.py`, and apply it to the live project.
- Findings and letters are never deleted: findings are archived (Chief Auditor), letters are marked Closed.
- A published finding's due date changes only through an approved extension request.

## Commands
- `npm run dev` — live preview at http://localhost:5173, reloads when you save
- `npm run build` — makes `dist/EAFUS.html`, the file you share
- `npm run check` — checks the 300-line rule and that the build works (run before every commit)
- `python tests/ui/test_ui.py` — the browser test, after `npm run build` (57 checks, every role)
- `bash supabase/tests/reset_db.sh && python supabase/tests/runtests.py` — the 64 database security checks
  (needs a local Postgres; never run against the live project)
