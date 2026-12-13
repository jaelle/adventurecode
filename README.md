# AdventureCode

Build a maze, choose a character, and use code blocks to guide them to a goal. AdventureCode began as Jaelle Scheuerman’s master’s project exploring visual programming through creating and solving adventures.

## Play the recovered demo

The browser-only recovery starts with Roxie, a robot dog who needs help finding the scattered parts of her spaceship. Try three adventures, then create a maze of your own.

**Hosted demo:** https://adventurecode.drjaelle.com/

To run it locally, from the repository directory:

```bash
python3 -m http.server 8000
```

Open **http://localhost:8000/demo/**. No database, Prolog installation, package installation, or external service is needed to play.

- Drag movement blocks into the workspace and connect them in order.
- Use a repeat block to repeat a sequence. **Show an example** supplies a working program for each tutorial.
- Select **Create your own maze** to choose a hero, goal, and setting, draw paths and walls, and place the characters.
- Save a maze on the current browser/device, or download it as a JSON file. Someone else can use **Open maze file** to play it. Maze files contain the maze, characters, and setting; they do not contain a solution program.

## What was recovered

The demo reuses the original artwork, Roxie story, custom movement/repeat blocks, and bundled Blockly release. Blockly has **not** been upgraded.

The original tutorial pages depended on database records that are missing from the included SQL snapshot. The three playable tutorial maps are **reconstructed examples**, based on the preserved progression from directional instructions to loops. They are not claimed to be the original levels.

A new browser-only shell replaces the Prolog page rendering and database/session plumbing for the demonstration. Its movement rules check destination walls and all board edges, recognize goals on row zero, and cancel pending moves when reset. Programs are read from the supported blocks as bounded movement instructions, without evaluating generated JavaScript. A small compatibility patch keeps the old toolbox’s SVG nodes in place on hover so block dragging works in current Chromium.

The demo supports local/file-based maze sharing. Accounts, online storage, uploads, and the original database-backed application have not been restored. Desktop mouse dragging and a 390px mobile layout have been checked in Chrome; this is not a claim of complete keyboard or physical-device touch support for the historical Blockly editor.

## Project history

| Location | Contents |
| --- | --- |
| `1.0/` | Earlier Ruby on Rails and CoffeeScript proof of concept. |
| `2.0/` | SWI-Prolog and CoffeeScript prototype, including server templates, database schema, artwork, and compiled browser scripts. |
| `demo/` | Playable recovery: tutorial maps, maze builder, persistence, and browser-side game rules. |
| `2.0/app/assets/demo-blockly.html` | Recovery iframe using the original Blockly and custom block definitions. |

The original Rails and Prolog source files are preserved. The Prolog application needs SWI-Prolog, PostgreSQL through ODBC, and a local `db_config.pl` that was intentionally excluded from Git. The database snapshot is incomplete, so it is not sufficient to reproduce the original server application as-is.

## Development checks

Game-rule checks require Node.js 18 or later:

```bash
npm test
```

The browser checks use Playwright and exercise actual block dragging, all tutorials, reset cancellation, maze editing, local saves, file-sharing round trips, invalid input, wall/edge collisions, and mobile layout. Install the browser once:

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

To use an existing Chrome installation instead, set `CHROME_PATH` to its executable path. The tests start a temporary local server and block external requests, checking that the demo works without a CDN.

Create a static hosting bundle with:

```bash
npm run build
```

Serve or publish `dist/`. The bundle contains the playable demo and its required artwork, Blockly scripts, and media; it excludes the historical server/database files. It works under a repository subpath as well as at a domain root.

GitHub Pages publishes the `dist/` bundle automatically when changes reach `master`, using `.github/workflows/pages.yml`. The custom domain is configured in the repository’s Pages settings.
