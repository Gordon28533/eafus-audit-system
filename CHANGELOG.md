# Changelog

## 2.5.0 — 2026-12-01
- Premium interface redesign: one design system (navy brand, neutral surfaces, colour only for status),
  Inter font, SVG icons instead of emoji, page headers on every tab, cleaner cards, tables and badges.
- Dates shown as "15 Sep 2026" and never split across lines; numbers right-aligned.
- Report and letter pages styled as documents, with A4 print margins.
- Works on phone-width screens.
- Fixed: the "Shade" button in the table editor did nothing.
- Project split into pages / components / data / styles, with a build step, a dev server and a rules check.

## 2.4.2 — 2026-12-01
- Fixed: Print buttons on Flash Report, Action Plan and Board Report printed the Management Letter or a blank page.
- Fixed: "&amp;" showing on screen instead of "&".
- Fixed: status and overdue days were frozen at 16 Sep 2026; they now use today's date.
- Fixed: critical findings sorted Medium above High.
- Fixed: typed text containing `<`, `>` or quotes could break the page or the Edit buttons.
- Fixed: inserting a table left stray "MOVE TABLE" text in the editor.
- Duplicate action plan and letter references are now blocked.

## 2.4.1
- Original single-file version.
