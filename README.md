# AdventureCode

Build a maze, choose a character, and use code blocks to guide them to a goal. AdventureCode is an educational game and human–computer interaction project developed by Jaelle Scheuerman during her master’s work. Its original design research explored how creating, solving, and sharing puzzles could introduce young children to computational thinking.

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

## The original idea

AdventureCode was designed primarily for children ages 5–9, with parents and teachers as supporting users. The aim was to help children become creators of technology through play: breaking problems into steps, recognizing patterns, and designing and testing instructions. Visual blocks made sequences and repetition accessible without requiring children to write programming syntax.

The design connected two activities:

- **Maze Solver:** narrative-guided puzzles introducing movement, instruction sequences, and loops.
- **Maze Builder:** an open-ended space to draw a maze, choose its setting, hero, and goal, and create a challenge for someone else to solve.

Customization and sharing were central to the concept. Interviews suggested that children enjoyed games they could discuss or play with friends, while teachers emphasized the value of tools that let children create something of their own.

Access also shaped the design. A browser-based app was chosen over an iPad-only application so the game could reach children using school computers and shared devices. Reading ability, developing mouse skills, touch interaction, and short play sessions were considered in the original requirements; narration and broader touch support were part of that design vision.

## Research and design process

The Fall 2014 project followed an iterative HCI process, documented for **HCI 598: Design, Implementation & Implications at Iowa State University**:

1. **Understand the users.** Interviews with four children ages 7–9 and two teachers, observations of children using an existing coding activity, and follow-up conversations with parents informed the requirements.
2. **Explore the interactions.** Balsamiq sketches were linked into a slideshow to explore tutorial lessons, maze creation, accounts, and sharing. Early feedback highlighted overly complicated language and unclear steps in the Maze Builder.
3. **Build an interactive prototype.** A Ruby on Rails, Bootstrap, and Blockly prototype made it possible to test drawing mazes, choosing settings, placing characters, and using custom code blocks.
4. **Evaluate and refine.** A formative usability study involved five children ages 7–10 and one adult with experience teaching Scratch. It combined paper and digital tasks, observation, interviews, and child-friendly feedback methods from the Fun Toolkit, including the Smileyometer and Again–Again table.

All six participants reported liking the block-based maze-solving activity. The study also revealed practical design problems: children missed expandable settings menus, and some needed help connecting blocks, understanding repetition, or deleting instructions. Recommendations included more visible customization choices, clearer demonstrations of block connections and loops, and a simpler maze-building flow.

This evaluation focused on usability and engagement. The original reports document the reasoning behind the interface, the prototypes used to explore it, and the changes suggested by participants.

*Research background: Jaelle Scheuerman, Adventure Code: Teaching Computational Thinking through Games, Fall 2014 design, prototyping, and evaluation reports and final presentation.*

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
