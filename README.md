# Club World Cup 2029 qualification tracker

Two parts:

| Part | Where | Who uses it |
|---|---|---|
| **Public page** (read-only) | `site/index.html` | Everyone. Has no editing controls. |
| **Admin editor** | `admin/admin.html` via `server.js` | Only you, on your own computer. |

All data lives in **`site/data.json`**. The admin editor saves to that file, so nothing is lost when you close VS Code or restart the server.

## Run it (VS Code)
1. Install Node.js (https://nodejs.org, version 18 or newer).
2. In VS Code: **File > Open Folder** and choose `club-tracker`.
3. Open the terminal (**Terminal > New Terminal**) and run:
   ```
   node server.js
   ```
4. Open **http://localhost:3000/admin** to edit and **http://localhost:3000/** to see the public view.
5. Stop the server with `Ctrl+C`. Run it again any time; your data is still in `site/data.json`.

## Scoring
- **UEFA:** 2 per win, 1 per draw, 0 per loss. Bonus: 4 for reaching the league phase, 5 for the round of 16, 1 each for the quarter-final, semi-final and final. Set the furthest stage reached with the **Stage** dropdown per season (or the +S / Advance stage buttons).
- **All other confederations:** 3 per win, 1 per draw, 3 per stage progressed.

## Using the admin
- Add clubs and their country on each confederation tab.
- Under **Tournament winners**, pick the winner of each season. That club is marked Qualified · Champion.
- Use **Live update** (+ Win, + Draw, + Stage progressed, Add points) as results come in. Use Undo to reverse an entry.
- The top of the page shows "Saved ✓". If it shows a red warning, the server is not running.

## Never lose progress
- Autosaves on every change to `site/data.json`.
- The previous version is kept as `site/data.json.bak`.
- A dated backup is created each day in `backups/`.
- Optional: put the folder in Git (`git init`, commit) or a synced folder (OneDrive, Dropbox).

## Publish for viewers (read-only)
Deploy only the **`site`** folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, Vercel).
- Do not upload `admin/`, `server.js` or `private/`. Viewers then cannot add clubs or points.
- To publish an update: edit in the admin, then re-deploy the `site` folder (Netlify drag-and-drop, or `git push` if the host is connected to a repo).
- The public page refreshes its data every minute and shows a **Last updated** time under the title. That time is set each time you save in the admin.

`server.js` listens on `127.0.0.1` only, so nobody else on your network can reach the editor.

## Preview the public page without Node
Install the **Live Server** extension, right-click `site/index.html` and choose **Open with Live Server**. (Editing needs `node server.js`.)

## One-click start in VS Code
The `.vscode/tasks.json` file adds a start button:
- Press **Cmd+Shift+B** (or **Terminal > Run Build Task**) to start the server.
- Stop it by clicking the trash can on the terminal panel, or press `Ctrl+C` in it.
- The task uses zsh (the macOS default) so it can find Node installed with nvm. On Windows or Linux, edit the `options` block in `tasks.json` or just run `node server.js`.
