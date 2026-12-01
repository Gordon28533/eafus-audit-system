# CLAUDE.md — rules for working on EAFUS

EAFUS (Enterprise Multi-Centre Audit Findings Unified System) tracks internal audit findings for the
Kumasi, Tema and Takoradi Takeover Centres and Head Office (Accra). It is plain HTML, CSS and JavaScript
with no framework and no npm dependencies. `npm run build` joins everything into one standalone file:
`dist/EAFUS.html`.

## Project rules (always follow)
1. Git must be set up. Make a save point (commit) before any cleanup or big change.
2. Clean up one folder at a time, and never change what the app does while cleaning up.
3. Keep code readable for a beginner. Plain words in comments.
4. Screens go in `src/pages`, shared pieces go in `src/components`, saving/loading/sample data goes in `src/data`.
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
  active filters). After changing data: call `saveToStorage()` then `renderAllViews()`.
- Data is stored in the browser's localStorage under key `audit_findings_unified_clean_v2_4_1`.
  Never rename this key: existing users would lose their saved data.
- The version number comes only from `package.json`. Write `{{VERSION}}` in HTML, or use `SYSTEM_VERSION` in JS.

## Safety rules for code
- Text from users or saved data must go through `escapeHtml()` before it is put into HTML.
- Values inside `onclick="fn('...')"` must go through `jsStr()`.
- Dates are stored as `YYYY-MM-DD` and shown with `fmtDate()`.
- `condition` (the 5-C "Conditions" field) is the only field that is allowed to hold HTML (tables).

## Commands
- `npm run dev` — live preview at http://localhost:5173, reloads when you save
- `npm run build` — makes `dist/EAFUS.html`, the file you share
- `npm run check` — checks the 300-line rule and that the build works (run before every commit)
