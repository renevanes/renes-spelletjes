# AGENTS.md — working on "Games"

Guide for every coding agent (OpenAI Codex, Claude Code, …) and for humans. Several agents may work on this
repository **at the same time**; the rules below keep that safe. The owner is Rene (Dutch); he talks Dutch.

## What this is
An Android games app: a WebView (`app/src/main/assets/index.html`, one large single-file web app built from
IIFE modules, ~45k lines) inside a small Java shell (`app/src/main/java/nl/rene/spelletjes/`). Installed apps update
themselves from this repository: they read `update/update.json` on `main` and download the signed web bundle
(`update/index.html`) or, for native changes, the APK from the GitHub release `app`.

## Repository layout
| Path | What | Who edits |
|---|---|---|
| `app/src/main/assets/index.html` | the whole web app (all games, menu, settings, sound engine) | agents |
| `app/src/main/java/`, `res/`, `AndroidManifest.xml` | native shell (WebView, updater, bridge) | agents, rarely |
| `games/` | per-game package sources, builders (`*build.py`), generators and tests; `pakket.py` builds a game, installs it into `index.html` and checks that both are equal | agents |
| `tests/` | app-wide Playwright tests (`tiles.mjs`, `smoke.mjs` run in CI; the others are regression tests) | agents |
| `tools/` | `build_web.py` (web bundle), `build_apk.sh` (APK), `release.py` (release pipeline) | rarely |
| `changes/` | release-note fragments, one file per change (see below) | agents |
| `update/`, `changelog.json` | **published release** — written only by the release workflow | **nobody by hand** |
| `secrets/`, `keys/` | signing material (encrypted / never committed) | **never** |
| `app/src/main/web/kern-app.js` | the app's side of the kern interface contract (`kernApp`, back button, `thCss`) | agents, rarely |
| `app/src/main/web/favicon.*`, `apple-touch-icon.png` | tab icon of the web version, a simplified app icon; `tools/build_web.py` puts it in the page, `pages.yml` adds the iOS icon | agents, rarely |
| `kern/` | **read-only copy** of the shared base framework ("de kern") from `renevanes/renes-tools`, with `KOPIE.json` | **nobody by hand** (see below) |

## The shared framework (`kern/`)
Spelletjes is moving onto the shared base framework of Rene's apps, the *kern*, which lives in `kern/` of
`renevanes/renes-tools` (Rene's choice, 20-12-2026: Tools stays the single source). `kern/` here is an exact copy made with
`kern/hulp/kopie.py`; CI fails when it differs (`python3 kern/hulp/kopie.py controleer kern`).
- Never edit `kern/` in this repository. A fix or wish for the kern goes to renes-tools (`kern/BIJDRAGEN.md`), then
  refresh the copy: `git clone --depth=1 https://github.com/renevanes/renes-tools /tmp/tools && python3 /tmp/tools/kern/hulp/kopie.py maak .`
- How the app connects to it: `kern/OVERSTAPPEN.md` and `kern/LEESMIJ.md` (contract, stable within 2.x).
- License: GPL-3.0-or-later (`LICENSE`), like Tools and the kern.
- Java: `App` fills in the kern contract (`Updater.app`, merk `renes-spelletjes`); `Updates` drives the kern `Updater`
  and keeps `updateInfo` and the startup guard (`WebStart`); updating itself is `Bijwerken` (below). `NATIVE_LEVEL` lives in
  `Updates.java`. `kern/java` is compiled into the APK; Checks compiles app + kern and runs `kern/tests/jvm`.
- Interface (Rene, 20-12-2026: kern scripts, own look): `tools/build_web.py` puts the kern windows (`kern/hulp/vensters.html`)
  and the kern scripts (`kern/web/volgorde.txt`, with `app/src/main/web/kern-app.js` as the contract) at the
  `<!--KERN: …-->` marker in `index.html`, **without** the kern's CSS (`rollen.css`, `iconen.css`, `werking.css`) and without `vooraf.html`. Globals of the kern
  are now available everywhere: `$`, `esc`, `store` (keys `rt.…`), `toast`, `askConfirm`, `openModal`, `openSheet`,
  `undoToast`, `t`, `fmtDate`/`fmtNum`/…, `KERN_VERSIE`. Spelletjes' own `$`, `store`, `openModal`, `askConfirm` live
  inside its IIFE and shadow them there; don't add top-level names that clash with the kern. Reserved element ids:
  `#modal`, `#sheet`, `#undo`, `#toast`, `#vg`, `#lockscr` (styled in Spelletjes' look at the end of the main `<style>`).
  Light/dark stays Spelletjes' own (`html.light`); the kern's `thCss` (from `vooraf.html`) is a no-op in `kern-app.js`.
- Updates: apps with the kern read `update/update.json` (signed with the APK key by `kern/hulp/updatelijst.py`, merk
  `renes-spelletjes-web2`) and download the APK from the GitHub release `app` (`tools/apk_bijlage.sh`). `update/bouw.json`
  keeps the native hash. The old format (root `update.json`, `web/`, `apk/`, EC key) is gone since 1.106 (Rene,
  21-12-2026); the app has no in-app feedback anymore. Checking, auto-download (wifi, then the menu bar says "tik op Installeren") and
  installing are `nl.rene.kern.Bijwerken` (kern 2.7.0; `App` sets the `Melder`, the Bridge calls `controleer`/`installeer`/
  `kijkenZet`); the page side is `kern/web/script/bijwerken.js` (`onUpdateStatus`), drawn by Spelletjes via
  `kernApp.updBalk`/`updControle`/`updInterface`/`versie` in the UPDATES section of `index.html`. Wat is er nieuw uses `kernNieuw`. The web bundle must contain `RENES-SPELLETJES-UI` (meta tag in `index.html`).
- Start guard: after loading a downloaded bundle, `MainActivity.pageLoaded` checks that the globals `Shell` and `GAMES` exist; two
  misses reject that version and the phone falls back to the one in the APK. `index.html` sets them as its very last step;
  keep that (`tests/startbewaking.mjs`, part of `npm test`).

## How to work (parallel-safe)
1. `git pull --rebase origin main` before you start and again right before you push.
2. Make focused changes. Prefer touching only the module of the game you work on; keep edits to shared code
   (Shell, `Sfx`/`Music`, settings, `GAMES`, `LEAVE`, `MODAL_GAME`) minimal — those are where parallel work collides.
3. Add a release-note fragment for every user-visible change: `changes/<short-slug>.md` containing 1–3 sentences in
   **Dutch**, written for players (e.g. `changes/klaverjas-scorebord.md`). Use a unique file name; never edit other
   agents' fragments. No fragment needed for invisible refactors/tests.
4. **Do not** change version numbers, `NATIVE_LEVEL`, `update/` or `changelog.json`.
   The release pipeline sets the version (code +1, name `1.<code-1>`), raises the native level automatically when Java,
   resources or the manifest changed, and publishes.
5. Build and test locally (needs Node 22 + Python 3; no Android SDK needed):
   ```sh
   npm ci && npx playwright install chromium
   npm run build          # -> build/web/index.html (minified; `npm run build:debug` for readable output)
   npm test               # tiles.mjs (opens every game, portrait+landscape) + smoke.mjs
   node tests/<x>.mjs     # extra regression tests; per-game tests live in games/ (e.g. node games/bh1.mjs)
   ```
   All tests default to `build/web/index.html`; set `APP_HTML=/path/to/index.html` to test another file. Start the browser with `appBrowser()` from
   `tests/browser-util.mjs` and end with a non-zero exit code on failure (`process.exitCode = 1`): a test that only prints its failures checks nothing.
6. Publish completed Games changes by default, unless Rene explicitly asks to hold a change.
   Commit the tested work for this task with a clear message and push to `main`, or merge its PR after `Checks` passes.
   If the push is rejected: `git pull --rebase origin main`, re-run the build + tests, push again.
7. The `Release` workflow then tests, builds, signs and publishes the new version (usually within ~10 minutes).
   Releases run one at a time; a run always releases the newest `main`, including everything pushed meanwhile.
   Verify the published version in `update/update.json`, the Android APK and the `Webversie` deployment before reporting it live.

## Product rules (from Rene)
- All in-app text is **Dutch**. Communicate with Rene in Dutch.
- Every game is an **original** version with its own name and art — no trademarked names, characters, logos, levels or
  music from commercial games (e.g. "Springvos" instead of Mario, "Woordbord" instead of Wordfeud, "Vuistduel" instead of
  Street Fighter). Family friendly (the app has child profiles and a daily play-time limit).
- Every game has separate options **Geluidseffecten** (`opt.sound`) and **Achtergrondmuziek** (`opt.music`, gated with
  `Sfx.gate('<id>', () => opt.music !== false)`), save/resume with a tile badge, stats, trophies, back-button handling
  via `LEAVE`, portrait + landscape, and the big-text mode.
- **Sound** is procedural (the `G` table in `Sfx`). A game's sounds are made in a Worker when that game opens: start their names with the game's id
  (`gwPick`), or list borrowed ones in `ALSO` in `Sfx`. `synth()` may use nothing from outside itself (`tests/geluid.mjs`). Rene dislikes crackly/tinny sound: only smooth sounds — sine /
  polyBLEP tones and filtered pink noise, attacks ≥ 1–2 ms, no white-noise click bursts, no `tanh` overdrive, no random
  impulses. The master chain already limits loudness.
- **Icons and colour** (Rene, 22-12-2026): no stock emoji or icon sets and no yellow buttons. Every emoji/symbol is drawn by us in
  `tools/iconen/tekeningen.py`; `tools/iconen/maak.py` turns them into the font "Games Iconen" (first in every `font-family`, also on
  canvas) and the `ReneGlyphs` svgs. Using a new emoji means drawing it there first (`tests/mobile.mjs` checks this).
  Style: thin lines of one weight (1.7 on a 24 grid), one solid detail per icon, colour only where it means something. Buttons are flat in
  the game's own `--accent` with `--on-accent` text; `--goud` is only for coins, stars and medals.
- **Win effect** (Rene, 26-12-2026: confetti is too simple and childish): no confetti. Every game calls the shared `WinGlans(host)` in `index.html`, two ribbons of
  light in the game's `--accent-rgb`; open the end dialog about 1.9 s later. `tests/winglans.mjs` checks every game that uses it.
- **Messages and tips** (Rene, 27-12-2026): show them with `Meld(el, text, html?)`; a leading symbol or "Tip:" becomes the icon. All looks live in
  the block "meldingen en tips" at the end of the main `<style>`; add a new message element to its lists instead of styling it per game.
- **Menus** (Rene, 30-12-2026: a settings menu must not be a long scrolling list): option windows (`OPTMENU`) and start windows are split into pages by `bladen()`
  (next to `dress` in `index.html`). In an option window every `.opt-section` becomes a page; options under an empty heading or `data-open` stay on the first page. In a start window
  the switches, the options in `#<id>Opts`/`#<id>OptList` and the `.stats` go to the page Instellingen (button top right); options needed to start a game are listed in `STARTKEUS`.
  Lists of more than about 40 levels are shown in parts (`LEVELS`). Games just render their options as before. `tests/menus.mjs` checks length, reachability and the back button.
- **Main screen** (Rene, 28-12-2026: short start, separate list of games; 29-12-2026: carousel, attractive, a good way in to find a game): `#menu` has two pages.
  `vw-start` shows a search button, the carousel `#promo` (new, daily and not yet played games, another choice every day), last played, the kinds (`#kinds`) and favourites;
  `vw-all` shows search, kinds ("Vandaag" is one of them) and the tiles, in steps with the button "Meer spellen" (a tile picture loads when the tile is first shown). `window.__menuView('start' | 'all', kind?)` switches; back goes from all games to the start.
  `appBrowser()` opens tests on all games with every tile shown (`window.__menuStep`); use `newContext({ start: true })` for the start page (`tests/home.mjs`).
- **Tablet** (Rene, 29-12-2026: bigger icons and cards, above all in Klaverjassen): the first script sets `html.tablet` on touch screens from 600 px wide.
  All sizes live in the block "tablet" at the end of the main `<style>`: bars, tool rows, messages and windows are enlarged with `zoom`. Add the tool row of a new game
  to that list, and let a canvas or board that has a maximum size grow when `html.tablet` is set. `tests/tablet.mjs` checks this.
- Performance target: smooth on a mid-range Android phone (test with Playwright CPU throttling 6×, ≥ 50 fps, after a few
  seconds, when the sounds of the opened game are made). Stop render loops when nothing moves.
- Robustness: after undo/restart/resume rebuild the view from the logic state; animation timers must stay finite and
  can never block input (a past NaN-timer bug froze Bushalte after "Terug"). New games ship with a fuzz test.

## Adding a game
A game is `games/<id>src/` plus `games/<id>build.py`, which makes its package (recent examples: `ls`, `bs`, `wq`, `vd`; `<id>1.mjs` is its test).
`python3 games/pakket.py install <id>` builds it and puts it in `app/src/main/assets/index.html`, new or over the previous version
(`INDEX=path/to/copy.html` for a copy). Never edit a game that has a builder only in `index.html`: `python3 games/pakket.py check` (in Checks) fails when
the source and the app differ. `games/<id>.json` is the package as it is installed now; only `install` writes it. The older games without a
builder (Patience, Klaverjassen, Goudgraver, Mijnenveger, Zeeslag, …) live only in `index.html`. Pick an unused 2-letter id (see `MODAL_GAME` in `index.html`).
Give the `gamesEntry` of a new game `added: 'YYYY-MM-DD'` (release day): the main screen marks it as "Nieuw" for 30 days
(`NEW_DAYS`) and shows it in the carousel on the start page and under the kind "Nieuw". Leave the date alone in later updates of that game.
Also add its id to `categories` in `index.html` (`tests/nieuw.mjs` fails when a game is in no category).
Add the id (and any extra storage keys) to `tools/lib/persistence.js` (`tools/build_web.py` puts it in the app), plus a check for its `.save` in `validLegacySave`:
only then is the game part of the back-up. `tests/backup.mjs` fails when a storage key is missing.

Planetensmelt (`pn`), Bergkoerier (`bk`) and Spinnezwaai (`sw`) share `games/arcade/kit.js`/`kit.css` (loop, particles, dialogs, options, save).
Edit `games/<id>src/` or the kit and run `python3 games/pakket.py install sw bk pn`; levels come from
`games/<id>gen.mjs`; tests: `node games/arcade/core.test.mjs` and `node games/arcade/ui.test.mjs [id]` (`PERF=1` measures frame times).

Plaats Delict (`pd`, moordmysteriepuzzels): edit `games/pdsrc/`, then `python3 games/pakket.py install pd`.
The generator only accepts puzzles that its own step-by-step solver solves without guessing; hints use the same solver. The 80 fixed cases are seeds
in `pdsrc/cases.json`: rerun `node games/pdgen.mjs` when `core.js` or the rooms/objects in `data.js` change. Tests: `node games/pdcore.test.mjs`, `node games/pd1.mjs`.

Sommen invullen (`si`), Getallen wegstrepen (`gw`), Wolkenkrabbers (`wo`) and Vakjes kleuren (`vk`) share everything in `games/cijfer/`: `core.js` (generator,
line solver, hints), `levels.js`, `pics.js` (the 60 pictures of `vk`), `kit.js`/`kit.css` (screen). Run `python3 games/pakket.py install gw wo si vk` after a
change. The 60 fixed puzzles per game are made on the phone from their number: changing `core.js` or `levels.js` changes them. Every puzzle must be
solvable line by line without guessing. Tests: `node games/cijfer/cijfer.test.mjs`, `node games/cijfer/cijfer1.mjs`.

## Never
- Commit keys, passwords or tokens (signing keys live only encrypted in `secrets/` and as a GitHub secret).
- Hand-edit the published files or force-push `main`.
- Remove other agents' work while resolving conflicts — merge both sides, then re-test.
