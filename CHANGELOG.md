# Changelog

## 3.0.0-alpha.1 — 2026-12-05 (Phase 1: shared data and logins)
- All data now lives in one shared Supabase database instead of each browser. Kumasi, Tema, Takoradi and
  Head Office all see the same findings.
- Sign-in with email and password; account menu with name, role, change password and sign out.
- Six roles (Chief Internal Auditor, Internal Auditor, Centre Manager, Department Focal Person, Executive
  Viewer, System Administrator). Each sees only the tabs and buttons their role uses; the database enforces
  who can see and change which rows.
- New findings start as Draft and are published by the Chief Auditor. Published due dates are locked.
- Self-Service notes are now dated progress notes kept as history (they used to overwrite the agreed action).
  "Mark Corrected" is removed until evidence upload arrives in Phase 2.
- Delete on findings is replaced by Archive (Chief Auditor). Letters can no longer be deleted.
- Departments are chosen from one list instead of typed.
- Conditions tables are cleaned of any hidden code (DOMPurify).
- Removed: Save/Restore backup buttons, the "saved in this browser" notice, Reset Sample Data, and the
  sample data itself. The Chief Auditor gets Export JSON and a one-time Import v2.5 backup.
- Fixed: the account menu could open behind the tab bar.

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
