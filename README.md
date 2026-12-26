# FormulaHub

Replay a Formula 1 race second by second, see where it was won, and ask what the pit wall could have done instead.

![The replay of the 2021 Spanish Grand Prix: running order, map and race feed](assets/readme/replay.webp)

This is the website. The API, the race data and the models are in a separate backend (FastAPI and Postgres).

## What it does

| Page | What you can do there |
|---|---|
| **Replay** | Every car on the map, with the running order, gaps, tyres, stops, flags and passes. Up to 50× speed, a short cut of the key moments, and nothing from later in the race on screen until you ask for it |
| **Laps** | Lap times, places, gaps, tyre stints and telemetry of up to four drivers |
| **Strategy** | Pause anywhere and ask the race engineer when to stop, for which tyres, and how likely it is to work |
| **Forecast** | The next lap and the chance of a pass, checked against what really happened |
| **You make the call** | Two famous decisions. Choose first, then see the odds and the real result |
| **Standings, Drivers, Teams, Compare** | The season round by round, and any two drivers side by side |
| **How good the models are** | Every model scored on races it did not learn from, with its mistakes |

An account is optional. It keeps favourites, saved races, your own order of the home page and the place where you stopped watching.

![The race engineer's call for Hamilton on lap 30](assets/readme/strategy.webp)

![Lap times and tyre stints of Hamilton and Verstappen](assets/readme/laps.webp)

![You make the call: lap 41 in Spain, stay out or box?](assets/readme/call.webp)

## How it is built

Next.js 16 (App Router), React 19 with the React Compiler, Tailwind CSS 4, plain JavaScript. The charts, the map, the motion, the dialogs and the toasts are the project's own code, with no libraries for them.

- **The replay runs outside React.** One clock drives a canvas and the few numbers that change, so it stays close to 60 frames a second on a processor slowed down four times. A whole race is a packed file of about 0.3 MB.
- **Pages arrive ready.** They are made on the server and kept for a few minutes. Phones get small AVIF pictures.
- **The browser only talks to this site.** `src/proxy.js` passes `/api` on to the backend, and the session is a cookie that scripts can't read.
- **Speed has a limit in the build.** `npm run budget` fails when a page gets heavier than `scripts/budget.json` allows.
- **Motion has its own switch**, full or calm, in the footer.

```text
src/app/          pages, styles and design tokens
src/components/   one folder per part of the site, plus ui/ for the shared pieces
src/lib/          data, race clock, map painter, motion, addresses
scripts/          size limits, page checks, pictures
tests/            node:test
```

## Run it

You need Node 22 and the backend on port 8000.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open http://localhost:3000. `.env.example` explains every setting.

| Command | What it does |
|---|---|
| `npm run build`, `npm start` | Build and serve the production site |
| `npm run lint`, `npm test` | ESLint and the tests |
| `npm run budget` | After a build: is any page heavier than allowed? |
| `npm run check:pages` | With the site running: opens the pages at 390, 1440 and 2000 px in Chrome and looks for errors, failed requests, sideways scroll, jumps and accessibility faults |
| `npm run images` | Remake `public/images` from the originals in `assets/images` |

## Data and rights

Timing data comes from [FastF1](https://github.com/theOehrly/Fast-F1), results from [Jolpica](https://github.com/jolpica/jolpica-f1). All credits are on the site's "Data and credits" page. `NEXT_PUBLIC_PHOTOS=off` builds the site without driver photos, car pictures and team badges.

FormulaHub is an unofficial student project. It is not associated with Formula 1 or its companies.
