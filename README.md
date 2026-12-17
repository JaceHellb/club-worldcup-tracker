# Club World Cup 2029 Qualification Tracker

An interactive FIFA Club World Cup qualification tracker featuring confederation-based club rankings, qualification standings, and tournament allocation systems.

## Overview

The Club World Cup Qualification Tracker is an independent project designed to model and visualize qualification for the FIFA Club World Cup.

The project tracks club performance across continental competitions, calculates power rankings using confederation-specific scoring systems, and determines qualification through configurable tournament allocation rules.

It includes separate qualification records for the 2025 and 2029 Club World Cup cycles.

## Features

- **Six Confederations:** Separate ranking and qualification systems for UEFA, CONMEBOL, CONCACAF, AFC, CAF, and OFC.
- **Four-Season Ranking Cycles:** Tracks club performance across four seasons within each qualification cycle.
- **Club Power Rankings:** Calculates cumulative points and rankings based on continental competition performance.
- **Qualification Standings:** Displays qualified clubs, ranking positions, and qualification cutoffs.
- **Continental Champions:** Accounts for continental tournament winners in qualification allocation.
- **Host Allocation:** Supports qualification spots allocated to host countries.
- **Country Restrictions:** Implements configurable limits on qualifying clubs from individual countries.
- **Disqualification Management:** Supports club disqualifications and replacement qualification.
- **Historical Qualification Cycles:** Maintains separate qualification records for the 2025 and 2029 tournaments.
- **Administrative Editor:** Provides tools for managing clubs, performance records, tournament winners, and qualification rules.

## Ranking System

Club rankings are calculated using performance points accumulated across four seasons within each confederation's continental competition.

### Scoring Rules

- **UEFA:** 2 points per win, 1 point per draw, and 0 points per loss. Additional stage bonuses include 4 points for reaching the league phase, 5 for reaching the round of 16, and 1 point each for reaching the quarter-finals, semi-finals, and final.
- **All Other Confederations:** 3 points per win, 1 point per draw, and 3 points per stage progressed.

The system uses configurable scoring rules and cumulative four-season totals to determine club rankings.

These calculations represent this project's own qualification model and are not intended to represent FIFA's official ranking or qualification methodology.

## Technologies

- HTML
- CSS
- JavaScript
- Node.js
- JSON

## Project Structure

| Directory / File | Description |
|---|---|
| `site/` | Public-facing qualification tracker and data. |
| `admin/` | Administrative interface. |
| `server.js` | Local server and data management. |
| `site/data.json` | Main ranking and qualification data. |
| `backups/` | Local dated data backups. |
| `private/` | Local administrative records. |

## Local Development

The project uses Node.js to run its local administrative server.

1. Install Node.js version 18 or newer.
2. Open the project folder in VS Code.
3. Open the integrated terminal.
4. Run:

```bash
node server.js
```

5. Open the administrative editor at `http://localhost:3000/admin`.
6. Open the public tracker at `http://localhost:3000/`.

The server runs locally on `127.0.0.1`. Each person running their own copy manages their own local project data.

### Administrative Features

- Add clubs and assign their countries within each confederation.
- Select continental tournament winners.
- Record wins, draws, and stage progression through the Live Update controls.
- Add custom points when necessary.
- Undo previous entries.
- View save status and administrative updates.

### Data Management

- Changes automatically save to `site/data.json`.
- A previous data version is retained as `site/data.json.bak`.
- Dated backups are created in `backups/`.
- Data remains available after restarting the local server.

## Deployment

The public-facing tracker is contained in the `site/` directory and is designed for static hosting.

Only the `site/` directory should be deployed to the public website. The administrative interface and local server are not part of the hosted deployment.

When changes are made through the local administrative editor, the updated `site/data.json` must be committed and pushed to GitHub for the hosted website to receive those changes.

The public tracker refreshes its data every minute and displays a Last Updated timestamp.

## VS Code Shortcut

The project includes a VS Code build task for starting the local server.

- Press `Cmd + Shift + B` or select **Terminal → Run Build Task** to start the server.
- Stop the server using `Ctrl + C` in the terminal.

## License and Copyright

Copyright © 2026. All rights reserved.

This project is provided under the accompanying Personal Use License. Personal, non-commercial local use is permitted subject to its terms. Public hosting, redistribution, and commercial use require prior written permission.

## Disclaimer

This is an independent, unofficial project and is not affiliated with, endorsed by, or associated with FIFA or any football confederation. All rankings and qualification calculations are based on this project's own configurable scoring and allocation model and should not be interpreted as official qualification standings or rankings.
