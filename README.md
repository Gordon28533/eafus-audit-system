# EAFUS — Enterprise Multi-Centre Audit Findings Unified System

Tracks internal audit findings, action plans and management letters for the Kumasi, Tema and Takoradi
Takeover Centres and Head Office (Accra).

## First-time setup
Double-click **`setup.bat`**. It creates the Git repository and the first save point, checks the project,
builds `dist/EAFUS.html` and opens the folder in VS Code.

## Run it

You need Node.js 18 or newer. There is nothing to install, because the project has no dependencies.

| What you want | Command |
| --- | --- |
| Work on the app with live preview | `npm run dev`, then open http://localhost:5173 |
| Make the file to share with colleagues | `npm run build`, which makes `dist/EAFUS.html` |
| Check the project rules before saving to Git | `npm run check` |

In VS Code you can also press **F5** to start the app with the debugger, or **Ctrl+Shift+B** to build.

`dist/EAFUS.html` is a single file. Anyone can open it by double-clicking: no internet, no install.

## What each folder is for (the simple version)

Think of the app as a **school building**:

- **`src/`** is everything we write by hand. It's the building plans.
  - **`pages/`** holds the **classrooms**. Each tab you click (Dashboard, Flash Report, Findings Registry…)
    is one room. Every room has two files: the `.html` file is what the room looks like, and the `.js` file
    is what happens in the room when you click things.
  - **`components/`** holds things **every room shares**: the header at the top, the tab bar, the icons,
    the pop-up forms, and small helpers that make text look neat.
  - **`data/`** is the **post office**. It signs people in, fetches their findings from the shared
    database, and sends their changes back.
  - **`vendor/`** holds **borrowed tools** written by other people (the Supabase connector and DOMPurify,
    which cleans pasted tables). We never edit these files.
  - **`styles/`** is the **paint and furniture**: colours, fonts, spacing, and how pages print.
  - **`index.html`** is the **front door**. It lists every piece and says what order to put them in.
  - **`main.js`** is the **bell that starts the school day**: it runs once when the page opens.
- **`tools/`** holds the **workers**. `build` glues every piece into one file, `dev` shows you a live
  preview while you work, and `check` makes sure the rules are followed.
- **`supabase/`** is the **rule book for the shared database**: the SQL that builds it and the security tests.
- **`tests/`** holds the **inspector**: a robot that signs in as each role and clicks through the app.
- **`dist/`** is the **finished building**: `EAFUS.html`, made by `npm run build`. Never edit it by hand,
  because it gets rebuilt.
- **`.vscode/`** holds VS Code settings, tasks (build, dev, check) and the F5 launch setup.

## Where your data lives

Since v3.0 everything is saved in one shared Supabase database (project *EAFUS Audit System*, London region).
Everyone signs in with their own email and password, and the database itself decides what each person may
see and change, based on their role and their centre/department. The app needs an internet connection.

Accounts are created by the System Administrator (no public sign-up). The Chief Auditor can download a
JSON export from the Findings Registry, and can import an old v2.5 backup file once.

## Releasing a new version

1. Change `"version"` in `package.json`, for example to `2.5.1`.
2. Add what changed to `CHANGELOG.md`.
3. Run `npm run check`, then `npm run build`.
4. Commit, then share `dist/EAFUS.html`.
